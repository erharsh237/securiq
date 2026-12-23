import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../config/supabase';

export const earlyAccessRouter = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_PLANS = new Set(['free', 'seed', 'scale']);

function cleanStr(value: unknown, max = 300): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

earlyAccessRouter.post('/', async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const name = cleanStr(body.name, 120);
    const email = cleanStr(body.email, 180).toLowerCase();
    const company = cleanStr(body.company, 160);
    const companySize = cleanStr(body.companySize || body.company_size, 40);
    const rawPlan = cleanStr(body.requestedPlan || body.requested_plan || 'seed', 20).toLowerCase();
    const requestedPlan = ALLOWED_PLANS.has(rawPlan) ? rawPlan : 'seed';
    const toolsUsed = cleanStr(body.toolsUsed || body.tools_used, 100);
    const headache = cleanStr(body.headache, 2000);
    const consent = body.consent === true || body.consent === 'on' || body.consent === 'true';
    const marketingOptIn =
      body.marketing_opt_in === true ||
      body.marketing_opt_in === 'on' ||
      body.marketing_opt_in === 'true';

    if (!name || !email || !company || !companySize || !toolsUsed) {
      res.status(400).json({ error: 'Please fill in all required fields.' });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!consent) {
      res.status(400).json({ error: 'Please agree to be contacted regarding your request.' });
      return;
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin
      .from('early_access_requests')
      .insert({
        name,
        email,
        company,
        company_size: companySize,
        requested_plan: requestedPlan,
        tools_used: toolsUsed,
        headache,
        consent,
        marketing_opt_in: marketingOptIn,
        status: 'new',
        source: 'marketing_site',
      })
      .select('id, created_at')
      .single();

    if (error) {
      console.error('[EarlyAccess] Insert failed:', error.message);
      res.status(500).json({ error: 'Unable to save request right now. Please try again.' });
      return;
    }

    res.status(201).json({ ok: true, id: data?.id, createdAt: data?.created_at });
  } catch (err) {
    console.error('[EarlyAccess] Error:', err);
    res.status(500).json({ error: 'Unable to process request right now.' });
  }
});
