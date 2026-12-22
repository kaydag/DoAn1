import type { NextFunction, Request, Response } from 'express'
import type { ZodType } from 'zod'
import { AppError } from '../errors.js'

type Schemas = { body?: ZodType; query?: ZodType; params?: ZodType }

// Kiểm tra request bằng zod. Express 5 không cho gán req.query nên query đã parse nằm ở res.locals.query
export function validate(schemas: Schemas) {
  return (req: Request, res: Response, next: NextFunction) => {
    const parse = (schema: ZodType, value: unknown) => {
      const result = schema.safeParse(value)
      if (!result.success) {
        throw new AppError(400, 'VALIDATION_ERROR', result.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ')
      }
      return result.data
    }
    if (schemas.body) req.body = parse(schemas.body, req.body ?? {})
    if (schemas.query) res.locals.query = parse(schemas.query, req.query)
    if (schemas.params) req.params = parse(schemas.params, req.params) as Request['params']
    next()
  }
}
