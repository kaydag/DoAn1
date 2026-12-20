import { supabase } from '../lib/supabase'
const API_URL = import.meta.env.VITE_API_URL ?? ''

// Lỗi từ backend: status HTTP + code (vd PRODUCT_NOT_FOUND) để giao diện chọn cách xử lý
export class ApiError extends Error {
  readonly status: number
  readonly code?: string

  constructor(status: number, code: string | undefined, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

// Gọi backend kèm access token của Supabase để server xác thực người dùng
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { data } = await supabase.auth.getSession()
  const headers = new Headers(init.headers)
  if (data.session) headers.set('Authorization', `Bearer ${data.session.access_token}`)
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json')

  const res = await fetch(`${API_URL}/api${path}`, { ...init, headers })
  if (!res.ok) {
    // Backend đang khởi động (Render) có thể trả HTML thay vì JSON
    const body = await res.json().catch(() => null)
    throw new ApiError(res.status, body?.code, body?.error ?? (res.statusText || 'Lỗi kết nối'))
  }
  return res.json() as Promise<T>
}
