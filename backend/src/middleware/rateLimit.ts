import type { Request } from 'express'
import { rateLimit } from 'express-rate-limit'

const message = { error: 'Bạn thao tác quá nhanh, vui lòng thử lại sau', code: 'RATE_LIMITED' }

// Quét: 30 lượt / phút / IP (giới hạn chi phí gọi OFF và AI về sau)
export const createScanLimiter = () =>
  rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message })

// Yêu cầu bổ sung: 10 lượt / giờ / người dùng (đặt sau requireAuth)
export const createProductRequestLimiter = () =>
  rateLimit({
    windowMs: 60 * 60_000,
    limit: 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    keyGenerator: (req: Request) => req.user!.id,
    message,
  })

export const scanLimiter = createScanLimiter()
export const productRequestLimiter = createProductRequestLimiter()
