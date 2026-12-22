import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppError } from '../../src/errors.js'
import type { BaselineRepo, ProductRepo, ScanRepo } from '../../src/services/repos/types.js'
import { createScanService, type ScanDeps } from '../../src/services/scanService.js'
import type { CategoryBaseline } from '../../src/types/product.js'
import { makeProduct } from '../helpers.js'

const VALID = '4006381333931'
const baseline: CategoryBaseline = {
  code: 'pefcr:x', kind: 'nonfood', name: 'x', efSingleScore: null, baselineScore: 50, source: 'JRC',
}

let products: { [K in keyof ProductRepo]: ReturnType<typeof vi.fn> }
let baselines: { findByCode: ReturnType<typeof vi.fn>; upsert: ReturnType<typeof vi.fn> }
let scans: { insert: ReturnType<typeof vi.fn>; listByUser: ReturnType<typeof vi.fn> }
let lookupOff: ReturnType<typeof vi.fn>
let service: ReturnType<typeof createScanService>

beforeEach(() => {
  products = {
    findByBarcode: vi.fn().mockResolvedValue(null),
    findById: vi.fn().mockResolvedValue(null),
    upsertByBarcode: vi.fn(async (p) => ({ ...makeProduct(), ...p, id: 'new-id' })),
    search: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn(),
  }
  baselines = { findByCode: vi.fn().mockResolvedValue(baseline), upsert: vi.fn().mockResolvedValue(undefined) }
  scans = { insert: vi.fn().mockResolvedValue(undefined), listByUser: vi.fn() }
  lookupOff = vi.fn().mockResolvedValue({ found: false })
  const deps: ScanDeps = {
    products: products as unknown as ProductRepo,
    baselines: baselines as unknown as BaselineRepo,
    scans: scans as unknown as ScanRepo,
    lookupOff,
  }
  service = createScanService(deps)
})

describe('scanBarcode', () => {
  it('barcode sai → 400 INVALID_BARCODE, không gọi repo', async () => {
    await expect(service.scanBarcode({ barcode: '123', method: 'barcode_manual' })).rejects.toMatchObject({
      status: 400, code: 'INVALID_BARCODE',
    })
    expect(products.findByBarcode).not.toHaveBeenCalled()
  })

  it('chuẩn hóa barcode có khoảng trắng trước khi tra', async () => {
    products.findByBarcode.mockResolvedValue(makeProduct({ baselineCode: 'pefcr:x' }))
    await service.scanBarcode({ barcode: ' 4006 381-333931 ', method: 'barcode_manual' })
    expect(products.findByBarcode).toHaveBeenCalledWith(VALID)
  })

  it('có trong DB → không gọi OFF, trả điểm', async () => {
    products.findByBarcode.mockResolvedValue(makeProduct({ baselineCode: 'pefcr:x' }))
    const r = await service.scanBarcode({ barcode: VALID, method: 'barcode_camera' })
    expect(lookupOff).not.toHaveBeenCalled()
    expect(r.greenScore?.score).toBe(50)
    expect(baselines.findByCode).toHaveBeenCalledWith('pefcr:x')
  })

  it('không có trong DB, OFF có → upsert rồi trả kết quả', async () => {
    const { id, ...fromOff } = makeProduct({ productName: 'Từ OFF', dataSource: 'openfoodfacts' })
    lookupOff.mockResolvedValue({ found: true, product: fromOff })
    const r = await service.scanBarcode({ barcode: VALID, method: 'barcode_manual' })
    expect(products.upsertByBarcode).toHaveBeenCalledWith(fromOff)
    expect(r.product.productName).toBe('Từ OFF')
  })

  it('upsert gặp trùng (repo trả bản ghi có sẵn) → vẫn thành công', async () => {
    const { id, ...fromOff } = makeProduct()
    lookupOff.mockResolvedValue({ found: true, product: fromOff })
    products.upsertByBarcode.mockResolvedValue(makeProduct({ id: 'existing', productName: 'Bản có sẵn' }))
    const r = await service.scanBarcode({ barcode: VALID, method: 'barcode_manual' })
    expect(r.product.id).toBe('existing')
  })

  it('không có ở đâu → 404 PRODUCT_NOT_FOUND', async () => {
    await expect(service.scanBarcode({ barcode: VALID, method: 'barcode_manual' })).rejects.toMatchObject({
      status: 404, code: 'PRODUCT_NOT_FOUND',
    })
  })

  it('OFF 503 → lỗi 503 chuyển lên', async () => {
    lookupOff.mockRejectedValue(new AppError(503, 'LOOKUP_UNAVAILABLE', 'x'))
    await expect(service.scanBarcode({ barcode: VALID, method: 'barcode_manual' })).rejects.toMatchObject({
      status: 503,
    })
  })

  it('khách → saved false, không lưu lịch sử', async () => {
    products.findByBarcode.mockResolvedValue(makeProduct({ baselineCode: 'pefcr:x' }))
    const r = await service.scanBarcode({ barcode: VALID, method: 'barcode_manual' })
    expect(r.saved).toBe(false)
    expect(scans.insert).not.toHaveBeenCalled()
  })

  it('đã đăng nhập → lưu lịch sử với methodVersion 1.0', async () => {
    products.findByBarcode.mockResolvedValue(makeProduct({ id: 'p1', baselineCode: 'pefcr:x' }))
    const r = await service.scanBarcode({ barcode: VALID, method: 'barcode_image', userId: 'u1' })
    expect(r.saved).toBe(true)
    expect(scans.insert).toHaveBeenCalledWith({
      userId: 'u1', productId: 'p1', method: 'barcode_image', greenScore: 50, greenGrade: 'C', methodVersion: '1.0',
    })
  })

  it('thiếu điểm nền → greenScore null, vẫn lưu lịch sử khi đăng nhập', async () => {
    products.findByBarcode.mockResolvedValue(makeProduct({ id: 'p1' }))
    const r = await service.scanBarcode({ barcode: VALID, method: 'barcode_manual', userId: 'u1' })
    expect(r.greenScore).toBeNull()
    expect(r.insufficientDataReason).toBe('Chưa xác định được ngành hàng')
    expect(baselines.findByCode).not.toHaveBeenCalled()
    expect(scans.insert).toHaveBeenCalledWith(expect.objectContaining({ greenScore: null, greenGrade: null }))
  })
})

describe('mã Agribalyse từ OFF chưa có trong category_baselines (khóa ngoại)', () => {
  const offWithAgb = (agribalyse: Record<string, unknown> | undefined) => {
    const { id, ...p } = makeProduct({ baselineCode: 'agb:99999', offEnvironmentalScore: 40 })
    return { ...p, rawData: { ecoscore_data: { agribalyse } } }
  }

  it('có ef_total → tạo dòng điểm nền trước khi lưu sản phẩm', async () => {
    baselines.findByCode.mockResolvedValue(null)
    lookupOff.mockResolvedValue({ found: true, product: offWithAgb({ code: '99999', ef_total: 0.3, is_beverage: 1 }) })
    await service.scanBarcode({ barcode: VALID, method: 'barcode_manual' })
    expect(baselines.upsert).toHaveBeenCalledWith(expect.objectContaining({ code: 'agb:99999', kind: 'beverage', efSingleScore: 0.3 }))
    expect(baselines.upsert.mock.invocationCallOrder[0]).toBeLessThan(products.upsertByBarcode.mock.invocationCallOrder[0])
    expect(products.upsertByBarcode).toHaveBeenCalledWith(expect.objectContaining({ baselineCode: 'agb:99999' }))
  })

  it('không có ef_total → bỏ baselineCode để không vi phạm khóa ngoại', async () => {
    baselines.findByCode.mockResolvedValue(null)
    lookupOff.mockResolvedValue({ found: true, product: offWithAgb(undefined) })
    const r = await service.scanBarcode({ barcode: VALID, method: 'barcode_manual' })
    expect(baselines.upsert).not.toHaveBeenCalled()
    expect(products.upsertByBarcode).toHaveBeenCalledWith(expect.objectContaining({ baselineCode: null }))
    expect(r.greenScore?.score).toBe(40)
  })
})

describe('getProduct', () => {
  it('id không tồn tại → 404 PRODUCT_NOT_FOUND', async () => {
    await expect(service.getProduct('nope')).rejects.toMatchObject({ status: 404, code: 'PRODUCT_NOT_FOUND' })
  })
  it('có → trả sản phẩm và điểm', async () => {
    products.findById.mockResolvedValue(makeProduct({ baselineCode: 'pefcr:x' }))
    const r = await service.getProduct('p1')
    expect(r.greenScore?.score).toBe(50)
  })
})
