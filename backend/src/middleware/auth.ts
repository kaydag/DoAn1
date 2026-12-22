import type { User } from '@supabase/supabase-js'
import type { NextFunction, Request, Response } from 'express'
import { supabase } from '../config/supabase.js'
import { AppError } from '../errors.js'

declare module 'express-serve-static-core' {
  interface Request {
    user?: User
  }
}

const bearer = (req: Request) => req.headers.authorization?.replace(/^Bearer /, '') || null

async function userFromToken(token: string): Promise<User | null> {
  const { data, error } = await supabase.auth.getUser(token)
  return error || !data.user ? null : data.user
}

// Xác thực access token do Supabase Auth cấp (gửi từ frontend qua header Authorization)
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token = bearer(req)
  if (!token) throw new AppError(401, 'UNAUTHORIZED', 'Chưa đăng nhập')

  const user = await userFromToken(token)
  if (!user) throw new AppError(401, 'UNAUTHORIZED', 'Token không hợp lệ')

  req.user = user
  next()
}

// Khách vẫn đi tiếp; token thiếu hoặc hết hạn cũng coi như khách
export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const token = bearer(req)
  if (token) req.user = (await userFromToken(token)) ?? undefined
  next()
}

// Đặt sau requireAuth. Admin được xác định bởi profiles.role = 'admin'
export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  const { data, error } = await supabase.from('profiles').select('role').eq('id', req.user!.id).maybeSingle()
  if (error) throw error
  if (data?.role !== 'admin') throw new AppError(403, 'FORBIDDEN', 'Không có quyền truy cập')
  next()
}
