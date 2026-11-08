import type { User } from '@supabase/supabase-js'
import type { NextFunction, Request, Response } from 'express'
import { supabase } from '../config/supabase.js'

declare module 'express-serve-static-core' {
  interface Request {
    user?: User
  }
}

// Xác thực access token do Supabase Auth cấp (gửi từ frontend qua header Authorization)
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace(/^Bearer /, '')
  if (!token) return res.status(401).json({ error: 'Chưa đăng nhập' })

  const { data, error } = await supabase.auth.getUser(token)
  if (error || !data.user) return res.status(401).json({ error: 'Token không hợp lệ' })

  req.user = data.user
  next()
}
