import { Router, type Response } from 'express';
import { z } from 'zod';
import { recordAuditLog } from '../audit/auditLogger';
import { getSupabaseAdmin } from '../config/supabase';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';

const router = Router();

const deleteAccountSchema = z.object({
  confirmEmail: z.string().trim().email(),
  confirmPhrase: z.literal('DELETE MY ACCOUNT'),
});

/**
 * GET /api/account/export
 * Exports the authenticated user's personal profile, org memberships, and audit summary (DPDP data portability).
 */
router.get('/export', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  const userId = req.auth!.userId;

  const [{ data: memberships }, { data: authUser }] = await Promise.all([
    admin
      .from('organization_members')
      .select('role, created_at, organizations(id, name, slug, plan_tier, created_at)')
      .eq('user_id', userId),
    admin.auth.admin.getUserById(userId),
  ]);

  return res.json({
    exportedAt: new Date().toISOString(),
    user: {
      id: userId,
      email: req.auth!.email,
      metadata: authUser?.user?.user_metadata || {},
      createdAt: authUser?.user?.created_at || null,
    },
    organizations: memberships || [],
  });
});

/**
 * DELETE /api/account
 * Deletes the authenticated user's account and personal data (DPDP right to erasure).
 * Safely preserves shared organizations when other members remain; cascades sole-owner organizations.
 */
router.delete('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = deleteAccountSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Please confirm your email and type DELETE MY ACCOUNT to delete your account.',
    });
  }

  if (parsed.data.confirmEmail.toLowerCase() !== req.auth!.email.toLowerCase()) {
    return res.status(403).json({
      error: 'Confirmation email does not match the signed-in account.',
    });
  }

  const admin = getSupabaseAdmin();
  const userId = req.auth!.userId;

  const { data: memberships, error: memErr } = await admin
    .from('organization_members')
    .select('org_id')
    .eq('user_id', userId);

  if (memErr) {
    return res.status(500).json({ error: 'Failed to inspect organization memberships.' });
  }

  for (const m of memberships || []) {
    const { count } = await admin
      .from('organization_members')
      .select('id', { count: 'exact', head: true })
      .eq('org_id', m.org_id);

    if ((count ?? 0) <= 1) {
      // Sole member: delete organization (cascades aws_accounts, scan_runs, findings, website_audits)
      await admin.from('organizations').delete().eq('id', m.org_id);
    } else {
      // Shared organization: remove only this user's membership so teammates' data is preserved
      await recordAuditLog({
        orgId: m.org_id,
        actorUserId: null,
        action: 'account.member_erased',
        resourceType: 'user',
        resourceId: userId,
      });
      await admin
        .from('organization_members')
        .delete()
        .eq('org_id', m.org_id)
        .eq('user_id', userId);
    }
  }

  // Revoke any API keys created by this user and remove personal trial activation record (DPDP erasure)
  await admin
    .from('api_keys')
    .update({ revoked_at: new Date().toISOString() })
    .eq('created_by', userId)
    .is('revoked_at', null);

  await admin.from('trial_activations').delete().eq('user_id', userId);

  const { error: deleteUserErr } = await admin.auth.admin.deleteUser(userId);
  if (deleteUserErr) {
    return res.status(500).json({ error: 'Failed to remove authentication user record.' });
  }

  return res.json({
    deleted: true,
    deletedAt: new Date().toISOString(),
  });
});

export default router;
