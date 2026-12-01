import { supabase } from '../lib/supabase'
const API_URL = import.meta.env.VITE_API_URL ?? ''

// Gọi backend kèm access token của Supabase để server xác thực người dùng
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { data } = await supabase.auth.getSession()
  const headers = new Headers(init.headers)
  if (data.session) headers.set('Authorization', `Bearer ${data.session.access_token}`)
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json')

  const res = await fetch(`${API_URL}/api${path}`, { ...init, headers })
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? res.statusText)
  return res.json() as Promise<T>
}
