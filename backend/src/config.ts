import 'dotenv/config'

function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Thiếu biến môi trường ${name}`)
  return value
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  corsOrigin: (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(','),
  supabaseUrl: required('SUPABASE_URL'),
  supabaseServiceRoleKey: required('SUPABASE_SERVICE_ROLE_KEY'),
  supabaseBucket: process.env.SUPABASE_BUCKET ?? 'uploads',
  offUserAgent: required('OFF_USER_AGENT'),
  // Số proxy đứng trước server (Render: 1) để req.ip là IP thật của client — dùng cho rate limit
  trustProxy: Number(process.env.TRUST_PROXY ?? 0),
}
