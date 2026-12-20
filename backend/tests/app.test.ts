import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { createApp } from '../src/app.js'
import { AppError } from '../src/errors.js'
import { validate } from '../src/middleware/validate.js'

const app = createApp((a) => {
  a.get('/test/app-error', () => {
    throw new AppError(418, 'TEAPOT', 'Tôi là ấm trà')
  })
  a.get('/test/crash', () => {
    throw new Error('bí mật nội bộ')
  })
  a.post('/test/validate', validate({ body: z.object({ name: z.string() }) }), (req, res) => {
    res.json(req.body)
  })
})

describe('app', () => {
  it('GET /api/health → 200 {status:"ok"}', async () => {
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ status: 'ok' })
  })

  it('route không tồn tại → 404 NOT_FOUND', async () => {
    const res = await request(app).get('/api/khong-co')
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Không tìm thấy', code: 'NOT_FOUND' })
  })

  it('AppError → đúng status/code/message', async () => {
    const res = await request(app).get('/test/app-error')
    expect(res.status).toBe(418)
    expect(res.body).toEqual({ error: 'Tôi là ấm trà', code: 'TEAPOT' })
  })

  it('lỗi thường → 500 INTERNAL, không lộ message', async () => {
    const res = await request(app).get('/test/crash')
    expect(res.status).toBe(500)
    expect(res.body).toEqual({ error: 'Lỗi máy chủ', code: 'INTERNAL' })
  })

  it('validate body sai → 400 VALIDATION_ERROR', async () => {
    const res = await request(app).post('/test/validate').send({ name: 1 })
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('VALIDATION_ERROR')
  })

  it('validate body đúng → đi tiếp', async () => {
    const res = await request(app).post('/test/validate').send({ name: 'a', extra: 1 })
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ name: 'a' })
  })
})
