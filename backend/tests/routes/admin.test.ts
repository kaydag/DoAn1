import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { makeProduct } from '../helpers.js'

let role = 'admin'
const repo = { search: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() }
const requests = { list: vi.fn(), review: vi.fn() }

vi.mock('../../src/config/supabase.js', () => ({
  supabase: {
    auth: { getUser: async () => ({ data: { user: { id: 'admin-1' } }, error: null }) },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { role }, error: null }) }) }) }),
  },
}))
vi.mock('../../src/services/repos/productRepo.js', () => ({ supabaseProductRepo: repo }))
vi.mock('../../src/services/repos/productRequestRepo.js', () => ({ supabaseProductRequestRepo: requests }))

const { createApp } = await import('../../src/app.js')
const app = createApp()
const auth = { Authorization: 'Bearer t' }
const ID = '3f1c2a4e-8b7d-4c3e-9a1b-2c3d4e5f6a7b'

beforeEach(() => {
  vi.clearAllMocks()
  role = 'admin'
})

describe('admin products', () => {
  it('user thường → 403 FORBIDDEN', async () => {
    role = 'user'
    const res = await request(app).get('/api/admin/products').set(auth)
    expect(res.status).toBe(403)
    expect(res.body.code).toBe('FORBIDDEN')
  })

  it('GET tìm kiếm với giá trị mặc định', async () => {
    repo.search.mockResolvedValue([makeProduct()])
    const res = await request(app).get('/api/admin/products?q=sữa').set(auth)
    expect(res.status).toBe(200)
    expect(res.body.items).toHaveLength(1)
    expect(repo.search).toHaveBeenCalledWith('sữa', 20, 0)
  })

  it('POST thiếu productName → 400', async () => {
    const res = await request(app).post('/api/admin/products').set(auth).send({ barcode: '4006381333931' })
    expect(res.status).toBe(400)
  })

  it('POST → 201, mặc định verified true, dataSource manual', async () => {
    repo.create.mockImplementation(async (p) => ({ ...makeProduct(), ...p }))
    const res = await request(app).post('/api/admin/products').set(auth)
      .send({ barcode: '4006 381 333931', productName: 'Nước suối', originCountry: 'vn' })
    expect(res.status).toBe(201)
    expect(repo.create).toHaveBeenCalledWith(expect.objectContaining({
      barcode: '4006381333931', productName: 'Nước suối', originCountry: 'VN', verified: true, dataSource: 'manual',
    }))
  })

  it('POST barcode sai checksum → 400', async () => {
    const res = await request(app).post('/api/admin/products').set(auth).send({ barcode: '123', productName: 'x' })
    expect(res.status).toBe(400)
  })

  it('PATCH không tồn tại → 404 PRODUCT_NOT_FOUND', async () => {
    repo.update.mockResolvedValue(null)
    const res = await request(app).patch(`/api/admin/products/${ID}`).set(auth).send({ verified: true })
    expect(res.status).toBe(404)
    expect(res.body.code).toBe('PRODUCT_NOT_FOUND')
  })

  it('DELETE → 204 ; không tồn tại → 404', async () => {
    repo.remove.mockResolvedValueOnce(true).mockResolvedValueOnce(false)
    expect((await request(app).delete(`/api/admin/products/${ID}`).set(auth)).status).toBe(204)
    expect((await request(app).delete(`/api/admin/products/${ID}`).set(auth)).status).toBe(404)
  })
})

describe('admin product requests', () => {
  it('GET lọc theo status', async () => {
    requests.list.mockResolvedValue([])
    const res = await request(app).get('/api/admin/product-requests?status=PENDING').set(auth)
    expect(res.status).toBe(200)
    expect(requests.list).toHaveBeenCalledWith('PENDING')
  })

  it('PATCH APPROVED → review với reviewerId là admin', async () => {
    requests.review.mockResolvedValue({ id: ID, status: 'APPROVED' })
    const res = await request(app).patch(`/api/admin/product-requests/${ID}`).set(auth).send({ status: 'APPROVED' })
    expect(res.status).toBe(200)
    expect(requests.review).toHaveBeenCalledWith(ID, 'APPROVED', 'admin-1')
  })

  it('PATCH status lạ → 400 ; không tồn tại → 404 REQUEST_NOT_FOUND', async () => {
    expect((await request(app).patch(`/api/admin/product-requests/${ID}`).set(auth).send({ status: 'X' })).status).toBe(400)
    requests.review.mockResolvedValue(null)
    const res = await request(app).patch(`/api/admin/product-requests/${ID}`).set(auth).send({ status: 'REJECTED' })
    expect(res.status).toBe(404)
    expect(res.body.code).toBe('REQUEST_NOT_FOUND')
  })
})
