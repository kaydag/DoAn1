import { describe, expect, it, vi } from 'vitest'
import { AppError } from '../../src/errors.js'
import { lookupOff, offToProduct } from '../../src/services/openFoodFacts.js'

const BARCODE = '4006381333931'

const offProduct = {
  code: BARCODE,
  product_name: 'Sữa tươi',
  brands: 'Vinamilk, Khác',
  quantity: '180 ml',
  image_front_url: 'https://img/1.jpg',
  packaging_materials_tags: ['en:tetra-pak'],
  labels_tags: ['en:eu-organic', 'en:roundtable-on-sustainable-palm-oil'],
  origins_tags: ['en:vietnam'],
  ingredients_analysis_tags: ['en:palm-oil'],
  ecoscore_score: 55,
  ecoscore_data: { agribalyse: { code: '19024' } },
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const found = (product: unknown) => json({ status: 1, product })
const notFound = () => json({ status: 0, status_verbose: 'product not found' }, 404)

// fetch giả: trả lời theo tên miền (food / beauty / products)
function fakeFetch(handlers: Record<'food' | 'beauty' | 'products', () => Promise<Response>>) {
  return vi.fn((url: string | URL | Request) => {
    const u = String(url)
    if (u.includes('openfoodfacts')) return handlers.food()
    if (u.includes('openbeautyfacts')) return handlers.beauty()
    return handlers.products()
  }) as unknown as typeof fetch
}

describe('lookupOff', () => {
  it('kho Food có sản phẩm → found, map đủ trường', async () => {
    const f = fakeFetch({ food: async () => found(offProduct), beauty: async () => notFound(), products: async () => notFound() })
    const r = await lookupOff(BARCODE, f)
    expect(r.found).toBe(true)
    if (!r.found) return
    expect(r.product).toMatchObject({
      barcode: BARCODE,
      productName: 'Sữa tươi',
      brand: 'Vinamilk',
      size: '180 ml',
      imageUrl: 'https://img/1.jpg',
      packagingMaterials: ['en:tetra-pak'],
      certifications: ['en:eu-organic', 'en:roundtable-on-sustainable-palm-oil'],
      originCountry: 'VN',
      containsPalmOil: true,
      palmOilRspo: true,
      offEnvironmentalScore: 55,
      baselineCode: 'agb:19024',
      dataSource: 'openfoodfacts',
      verified: false,
    })
  })

  it('chỉ kho Beauty có → found', async () => {
    const f = fakeFetch({ food: async () => notFound(), beauty: async () => found({ product_name: 'Kem' }), products: async () => notFound() })
    const r = await lookupOff(BARCODE, f)
    expect(r.found && r.product.productName).toBe('Kem')
  })

  it('cả 3 không có → found false', async () => {
    const f = fakeFetch({ food: async () => notFound(), beauty: async () => notFound(), products: async () => notFound() })
    expect(await lookupOff(BARCODE, f)).toEqual({ found: false })
  })

  it('cả 3 lỗi mạng → AppError 503 LOOKUP_UNAVAILABLE', async () => {
    const boom = async () => { throw new Error('timeout') }
    const f = fakeFetch({ food: boom, beauty: boom, products: boom })
    const err = await lookupOff(BARCODE, f).catch((e) => e)
    expect(err).toBeInstanceOf(AppError)
    expect(err).toMatchObject({ status: 503, code: 'LOOKUP_UNAVAILABLE' })
  })

  it('một kho lỗi, hai kho không có → found false (không 503)', async () => {
    const f = fakeFetch({ food: async () => { throw new Error('x') }, beauty: async () => notFound(), products: async () => notFound() })
    expect(await lookupOff(BARCODE, f)).toEqual({ found: false })
  })

  it('HTTP 500 coi như lỗi kho đó', async () => {
    const f = fakeFetch({ food: async () => json({}, 500), beauty: async () => json({}, 500), products: async () => json({}, 500) })
    await expect(lookupOff(BARCODE, f)).rejects.toMatchObject({ code: 'LOOKUP_UNAVAILABLE' })
  })

  it('gửi User-Agent từ config', async () => {
    const f = fakeFetch({ food: async () => notFound(), beauty: async () => notFound(), products: async () => notFound() })
    await lookupOff(BARCODE, f)
    const init = (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1] as RequestInit
    expect(new Headers(init.headers).get('User-Agent')).toBe('GreenHabit-test/1.0')
  })
})

describe('offToProduct', () => {
  it('thiếu tên và bao bì → tên dự phòng, mảng rỗng, không lỗi', () => {
    const p = offToProduct(BARCODE, {})
    expect(p.productName).toBe(`Sản phẩm ${BARCODE}`)
    expect(p.packagingMaterials).toEqual([])
    expect(p.certifications).toEqual([])
    expect(p.originCountry).toBeNull()
    expect(p.containsPalmOil).toBeNull()
    expect(p.offEnvironmentalScore).toBeNull()
    expect(p.baselineCode).toBeNull()
  })

  it('không có dầu cọ → false', () => {
    expect(offToProduct(BARCODE, { ingredients_analysis_tags: ['en:palm-oil-free'] }).containsPalmOil).toBe(false)
  })

  it('ưu tiên environmental_score_score hơn ecoscore_score', () => {
    expect(offToProduct(BARCODE, { environmental_score_score: 40, ecoscore_score: 55 }).offEnvironmentalScore).toBe(40)
  })
})
