import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppError } from '../../src/errors.js'
import { makeProduct } from '../helpers.js'

const scanBarcode = vi.fn()
const getProduct = vi.fn()
const listByUser = vi.fn()
const createRequest = vi.fn()

vi.mock('../../src/config/supabase.js', () => ({
  supabase: {
    auth: {
      getUser: async (token: string) =>
        token === 'good' ? { data: { user: { id: 'u1' } }, error: null } : { data: { user: null }, error: {} },
    },
  },
}))
vi.mock('../../src/services/scanService.js', () => ({ scanService: { scanBarcode, getProduct } }))
vi.mock('../../src/services/repos/scanRepo.js', () => ({ supabaseScanRepo: { listByUser } }))
vi.mock('../../src/services/repos/productRequestRepo.js', () => ({
  supabaseProductRequestRepo: { create: createRequest },
}))

const { createApp } = await import('../../src/app.js')
const app = createApp()

const view = {
  product: { ...makeProduct(), rawData: { secret: 1 } },
  greenScore: null,
  insufficientDataReason: 'Chưa xác định được ngành hàng',
}

beforeEach(() => vi.clearAllMocks())

describe('POST /api/scan/barcode', () => {
  it('hợp lệ → 200 đủ trường', async () => {
    scanBarcode.mockResolvedValue({ ...view, saved: false })
    const res = await request(app).post('/api/scan/barcode').send({ barcode: '4006381333931', method: 'barcode_manual' })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ greenScore: null, insufficientDataReason: 'Chưa xác định được ngành hàng', saved: false })
    expect(res.body.product.productName).toBe('Sản phẩm thử')
    expect(scanBarcode).toHaveBeenCalledWith({ barcode: '4006381333931', method: 'barcode_manual', userId: undefined })
  })

  it('đã đăng nhập → truyền userId', async () => {
    scanBarcode.mockResolvedValue({ ...view, saved: true })
    await request(app).post('/api/scan/barcode').set('Authorization', 'Bearer good')
      .send({ barcode: '4006381333931', method: 'barcode_camera' })
    expect(scanBarcode).toHaveBeenCalledWith(expect.objectContaining({ userId: 'u1' }))
  })

  it('response không lộ rawData, baselineCode, offEnvironmentalScore', async () => {
    scanBarcode.mockResolvedValue({ ...view, saved: false })
    const res = await request(app).post('/api/scan/barcode').send({ barcode: '4006381333931', method: 'barcode_manual' })
    expect(res.body.product).not.toHaveProperty('rawData')
    expect(res.body.product).not.toHaveProperty('baselineCode')
    expect(res.body.product).not.toHaveProperty('offEnvironmentalScore')
  })

  it('thiếu method → 400 VALIDATION_ERROR', async () => {
    const res = await request(app).post('/api/scan/barcode').send({ barcode: '4006381333931' })
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('VALIDATION_ERROR')
  })

  it('service ném 404 → 404 PRODUCT_NOT_FOUND', async () => {
    scanBarcode.mockRejectedValue(new AppError(404, 'PRODUCT_NOT_FOUND', 'Chưa có dữ liệu cho sản phẩm này'))
    const res = await request(app).post('/api/scan/barcode').send({ barcode: '4006381333931', method: 'barcode_manual' })
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Chưa có dữ liệu cho sản phẩm này', code: 'PRODUCT_NOT_FOUND' })
  })
})

it('POST /api/scan/image → 501 NOT_IMPLEMENTED', async () => {
  const res = await request(app).post('/api/scan/image')
  expect(res.status).toBe(501)
  expect(res.body.code).toBe('NOT_IMPLEMENTED')
})

describe('GET /api/products/:id', () => {
  it('id không phải uuid → 400', async () => {
    expect((await request(app).get('/api/products/abc')).status).toBe(400)
  })
  it('hợp lệ → 200', async () => {
    getProduct.mockResolvedValue(view)
    const res = await request(app).get('/api/products/3f1c2a4e-8b7d-4c3e-9a1b-2c3d4e5f6a7b')
    expect(res.status).toBe(200)
    expect(res.body.product).not.toHaveProperty('rawData')
  })
})

describe('GET /api/scans/me', () => {
  it('không token → 401', async () => {
    expect((await request(app).get('/api/scans/me')).status).toBe(401)
  })
  it('limit=100 → 400', async () => {
    const res = await request(app).get('/api/scans/me?limit=100').set('Authorization', 'Bearer good')
    expect(res.status).toBe(400)
  })
  it('mặc định limit 20 → { items }', async () => {
    listByUser.mockResolvedValue([])
    const res = await request(app).get('/api/scans/me').set('Authorization', 'Bearer good')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ items: [] })
    expect(listByUser).toHaveBeenCalledWith('u1', 20, undefined)
  })
})

describe('POST /api/product-requests', () => {
  it('không token → 401', async () => {
    expect((await request(app).post('/api/product-requests').send({ barcode: '4006381333931' })).status).toBe(401)
  })
  it('barcode sai → 400', async () => {
    const res = await request(app).post('/api/product-requests').set('Authorization', 'Bearer good').send({ barcode: '123' })
    expect(res.status).toBe(400)
  })
  it('hợp lệ → 201, barcode đã chuẩn hóa', async () => {
    createRequest.mockResolvedValue({ id: 'r1' })
    const res = await request(app).post('/api/product-requests').set('Authorization', 'Bearer good')
      .send({ barcode: '4006 381 333931', note: 'Thiếu' })
    expect(res.status).toBe(201)
    expect(createRequest).toHaveBeenCalledWith({ userId: 'u1', barcode: '4006381333931', productName: undefined, note: 'Thiếu' })
  })
  it('trùng → 409 DUPLICATE_REQUEST', async () => {
    createRequest.mockRejectedValue(new AppError(409, 'DUPLICATE_REQUEST', 'Bạn đã gửi yêu cầu cho sản phẩm này'))
    const res = await request(app).post('/api/product-requests').set('Authorization', 'Bearer good').send({ barcode: '4006381333931' })
    expect(res.status).toBe(409)
    expect(res.body.code).toBe('DUPLICATE_REQUEST')
  })
})
