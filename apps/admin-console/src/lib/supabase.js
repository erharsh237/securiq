import { createClient } from '@supabase/supabase-js'

const rawUrl = import.meta.env.VITE_SUPABASE_URL || ''
const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''
const normalizedUrl = rawUrl.replace(/["']/g, '').trim().replace(/\/rest\/v1\/?$/i, '')

export const supabase = createClient(
  normalizedUrl,
  rawKey.replace(/["']/g, '').trim(),
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      storage: typeof window !== 'undefined' ? window.sessionStorage : undefined,
      storageKey: 'securiq_owner_console_auth'
    }
  }
)
