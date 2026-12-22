import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const getUser = vi.fn()
const profileRole = vi.fn()

vi.mock('../../src/config/supabase.js', () => ({
  supabase: {
    auth: { getUser: (token: string) => getUser(token) },
    from: () => ({
      select: () => ({
        eq: (_col: string, id: string) => ({ maybeSingle: async () => ({ data: profileRole(id), error: null }) }),
      }),
    }),
  },
}))

const { createApp } = await import('../../src/app.js')
const { optionalAuth, requireAdmin, requireAuth } = await import('../../src/middleware/auth.js')
const { createScanLimiter } = await import('../../src/middleware/rateLimit.js')

const app = createApp((a) => {
  a.get('/t/optional', optionalAuth, (req, res) => res.json({ userId: req.user?.id ?? null }))
  a.get('/t/required', requireAuth, (req, res) => res.json({ userId: req.user!.id }))
  a.get('/t/admin', requireAuth, requireAdmin, (_req, res) => res.json({ ok: true }))
  a.get('/t/limited', createScanLimiter(), (_req, res) => res.json({ ok: true }))
})

beforeEach(() => {
  getUser.mockReset()
  profileRole.mockReset()
  getUser.mockImplementation(async (token: string) =>
    token === 'good'
      ? { data: { user: { id: 'u1' } }, error: null }
      : { data: { user: null }, error: { message: 'expired' } },
  )
})

describe('optionalAuth', () => {
  it('không token → khách', async () => {
    const res = await request(app).get('/t/optional')
    expect(res.status).toBe(200)
    expect(res.body.userId).toBeNull()
  })
  it('token hết hạn → vẫn là khách, không 401', async () => {
    const res = await request(app).get('/t/optional').set('Authorization', 'Bearer expired')
    expect(res.status).toBe(200)
    expect(res.body.userId).toBeNull()
  })
  it('token hợp lệ → req.user', async () => {
    const res = await request(app).get('/t/optional').set('Authorization', 'Bearer good')
    expect(res.body.userId).toBe('u1')
  })
})

describe('requireAuth', () => {
  it('không token → 401 UNAUTHORIZED', async () => {
    const res = await request(app).get('/t/required')
    expect(res.status).toBe(401)
    expect(res.body.code).toBe('UNAUTHORIZED')
  })
  it('token sai → 401 UNAUTHORIZED', async () => {
    const res = await request(app).get('/t/required').set('Authorization', 'Bearer expired')
    expect(res.status).toBe(401)
    expect(res.body.code).toBe('UNAUTHORIZED')
  })
})

describe('requireAdmin', () => {
  it('role user → 403 FORBIDDEN', async () => {
    profileRole.mockReturnValue({ role: 'user' })
    const res = await request(app).get('/t/admin').set('Authorization', 'Bearer good')
    expect(res.status).toBe(403)
    expect(res.body.code).toBe('FORBIDDEN')
  })
  it('role admin → 200', async () => {
    profileRole.mockReturnValue({ role: 'admin' })
    const res = await request(app).get('/t/admin').set('Authorization', 'Bearer good')
    expect(res.status).toBe(200)
  })
})

describe('scanLimiter', () => {
  it('lượt thứ 31 trong 1 phút → 429 RATE_LIMITED', async () => {
    for (let i = 0; i < 30; i++) expect((await request(app).get('/t/limited')).status).toBe(200)
    const res = await request(app).get('/t/limited')
    expect(res.status).toBe(429)
    expect(res.body.code).toBe('RATE_LIMITED')
  })
})
