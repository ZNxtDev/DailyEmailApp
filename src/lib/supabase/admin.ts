import 'server-only'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { env, requireEnv } from '@/lib/env'

/**
 * Service-role Supabase client — bypasses RLS. Server-only.
 * Use for trusted background work (e.g. the cron digest pipeline), never per-user requests.
 */
export function createAdminClient() {
  return createSupabaseClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    requireEnv('SUPABASE_SERVICE_ROLE_KEY'),
    {
      auth: { autoRefreshToken: false, persistSession: false },
    },
  )
}
