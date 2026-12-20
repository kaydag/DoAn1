import request from 'supertest'
import { expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { createScanLimiter } from '../src/middleware/rateLimit.js'

// Sau proxy của Render, mỗi người dùng phải có bộ đếm rate limit riêng theo X-Forwarded-For
it('rate limit tách theo IP thật của client khi chạy sau proxy', async () => {
  const app = createApp((a) => a.get('/t/limited', createScanLimiter(), (_req, res) => res.json({ ok: true })))
  for (let i = 0; i < 30; i++) {
    await request(app).get('/t/limited').set('X-Forwarded-For', '203.0.113.1')
  }
  expect((await request(app).get('/t/limited').set('X-Forwarded-For', '203.0.113.1')).status).toBe(429)
  expect((await request(app).get('/t/limited').set('X-Forwarded-For', '203.0.113.2')).status).toBe(200)
})
