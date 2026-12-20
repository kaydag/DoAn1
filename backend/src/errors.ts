import type { NextFunction, Request, Response } from 'express'

// Lỗi nghiệp vụ có mã để frontend phân biệt luồng (A1, A2, E1...)
export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'AppError'
  }
}

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ error: 'Không tìm thấy', code: 'NOT_FOUND' })
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message, code: err.code })
  }
  console.error(err)
  res.status(500).json({ error: 'Lỗi máy chủ', code: 'INTERNAL' })
}
