import { createClient } from '@supabase/supabase-js'
import { config } from '../config.js'

// Client quyền admin (service role) — bỏ qua RLS, chỉ dùng phía server
export const supabase = createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
})
