import { afterEach, beforeEach, expect, it, vi } from 'vitest'

let session: { access_token: string } | null = null
vi.mock('../../src/lib/supabase', () => ({
  supabase: { auth: { getSession: async () => ({ data: { session } }) } },
}))

const { api, ApiError } = await import('../../src/services/api')
const { scanBarcode } = await import('../../src/services/scanService')

const fetchMock = vi.fn()
beforeEach(() => {
  session = null
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => vi.unstubAllGlobals())

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

it('lỗi JSON → ApiError có status, code, message', async () => {
  fetchMock.mockResolvedValue(json({ error: 'Chưa có dữ liệu', code: 'PRODUCT_NOT_FOUND' }, 404))
  const err = await api('/x').catch((e) => e)
  expect(err).toBeInstanceOf(ApiError)
  expect(err).toBeInstanceOf(Error)
  expect(err).toMatchObject({ status: 404, code: 'PRODUCT_NOT_FOUND', message: 'Chưa có dữ liệu' })
})

it('body không phải JSON (HTML 502) → ApiError không có code', async () => {
  fetchMock.mockResolvedValue(new Response('<html>Bad Gateway</html>', { status: 502, statusText: 'Bad Gateway' }))
  const err = await api('/x').catch((e) => e)
  expect(err).toBeInstanceOf(ApiError)
  expect(err.status).toBe(502)
  expect(err.code).toBeUndefined()
  expect(err.message.length).toBeGreaterThan(0)
})

it('thành công → trả JSON', async () => {
  fetchMock.mockResolvedValue(json({ ok: 1 }))
  expect(await api('/x')).toEqual({ ok: 1 })
})

it('có session → gửi Authorization Bearer', async () => {
  session = { access_token: 'tok' }
  fetchMock.mockResolvedValue(json({}))
  await api('/x')
  const init = fetchMock.mock.calls[0][1] as RequestInit
  expect(new Headers(init.headers).get('Authorization')).toBe('Bearer tok')
})

it('scanBarcode gửi POST /api/scan/barcode với {barcode, method}', async () => {
  fetchMock.mockResolvedValue(json({ product: { id: 'p1' }, greenScore: null, insufficientDataReason: null, saved: false }))
  const r = await scanBarcode('4006381333931', 'barcode_manual')
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
  expect(url).toBe('/api/scan/barcode')
  expect(init.method).toBe('POST')
  expect(JSON.parse(init.body as string)).toEqual({ barcode: '4006381333931', method: 'barcode_manual' })
  expect(r.product.id).toBe('p1')
})
