import { createClient } from '@supabase/supabase-js'
import { setCorsHeaders } from './_cors.js'
import { checkRateLimit } from './_rateLimit.js'

function getSupabaseAdmin() {
  const rawUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim()
  const url = rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '')
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()
  if (!url || !key) return null
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

export default async function handler(req, res) {
  setCorsHeaders(req, res)

  if (req.method === 'OPTIONS') {
    return res.status(204).end()
  }
  if (checkRateLimit(req, res, { max: 20, windowMs: 60000 })) return
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed.' })
  }
  if (req.headers?.['sec-fetch-site'] === 'cross-site') {
    return res.status(403).json({ error: 'Cross-site request blocked by security policy.' })
  }

  let body = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' })
    }
  }

  const subject = String(body?.subject || '').trim().slice(0, 200)
  const message = String(body?.message || '').trim().slice(0, 4000)
  const category = String(body?.category || 'feedback').trim().slice(0, 40)
  const priority = ['low', 'normal', 'high', 'urgent'].includes(body?.priority) ? body.priority : 'normal'
  let userEmail = String(body?.userEmail || '').trim().toLowerCase().slice(0, 180)
  const workspaceName = String(body?.workspaceName || '').trim().slice(0, 120)
  let userId = null

  if (!message || message.length < 5) {
    return res.status(400).json({ error: 'Please write a short feedback message (at least 5 characters).' })
  }

  const supabaseAdmin = getSupabaseAdmin()
  if (!supabaseAdmin) {
    return res.status(503).json({ error: 'Feedback storage is not configured on the server.' })
  }

  const authHeader = req.headers?.authorization || req.headers?.Authorization || ''
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim()
    if (token) {
      try {
        const { data: authData } = await supabaseAdmin.auth.getUser(token)
        if (authData?.user) {
          userId = authData.user.id
          userEmail = (authData.user.email || userEmail).toLowerCase()
        }
      } catch {
        // Invalid token: do not trust client-supplied userId
      }
    }
  }

  const finalSubject = subject || `[${category.toUpperCase()}] Workspace Feedback${workspaceName ? ` · ${workspaceName}` : ''}`

  try {
    const row = {
      subject: finalSubject,
      message,
      email: userEmail || null,
      user_id: userId,
      status: 'open',
      priority,
      source: 'workspace',
      category,
      metadata: {
        account_id: userId || null,
        registered_email: userEmail || null,
        workspace_name: workspaceName || null,
        submitted_from: 'app.securiq.co'
      }
    }

    const { data, error } = await supabaseAdmin
      .from('support_tickets')
      .insert(row)
      .select('id, status, created_at')
      .single()

    if (error) {
      // Fallback for minimal support_tickets schema without category/metadata columns
      const { data: fallbackData, error: fallbackErr } = await supabaseAdmin
        .from('support_tickets')
        .insert({
          subject: finalSubject,
          message,
          email: userEmail || null,
          user_id: userId,
          status: 'open',
          priority,
          source: 'workspace'
        })
        .select('id, status, created_at')
        .single()

      if (fallbackErr) {
        return res.status(500).json({ error: fallbackErr.message || 'Could not save feedback.' })
      }
      return res.status(201).json({ ok: true, ticket: fallbackData })
    }

    return res.status(201).json({ ok: true, ticket: data })
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Unexpected error saving feedback.' })
  }
}
