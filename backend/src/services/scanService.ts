import { AppError } from '../errors.js'
import type { GreenScoreResult, NewProduct, Product, ScanMethod } from '../types/product.js'
import { isValidEan, normalizeBarcode } from './barcode.js'
import { computeGreenScore, METHOD_VERSION } from './greenScore/index.js'
import { lookupOff, offBaseline, type OffLookup } from './openFoodFacts.js'
import { supabaseBaselineRepo } from './repos/baselineRepo.js'
import { supabaseProductRepo } from './repos/productRepo.js'
import { supabaseScanRepo } from './repos/scanRepo.js'
import type { BaselineRepo, ProductRepo, ScanRepo } from './repos/types.js'

export interface ScanDeps {
  products: ProductRepo
  baselines: BaselineRepo
  scans: ScanRepo
  lookupOff: (barcode: string) => Promise<OffLookup>
}

export interface ProductView extends GreenScoreResult {
  product: Product
}

// Điều phối luồng quét: kiểm tra mã → DB → Open Food Facts (cache) → tính điểm → lưu lịch sử
export function createScanService(deps: ScanDeps) {
  async function evaluate(product: Product): Promise<ProductView> {
    const baseline = product.baselineCode ? await deps.baselines.findByCode(product.baselineCode) : null
    return { product, ...computeGreenScore(product, baseline) }
  }

  // products.baseline_code có khóa ngoại tới category_baselines: mã Agribalyse lạ từ OFF
  // thì tạo dòng điểm nền từ ef_total OFF gửi kèm, không có thì bỏ mã
  async function ensureBaseline(p: NewProduct): Promise<NewProduct> {
    if (!p.baselineCode || (await deps.baselines.findByCode(p.baselineCode))) return p
    const fromOff = offBaseline((p.rawData ?? {}) as Record<string, unknown>)
    if (fromOff?.code === p.baselineCode) {
      await deps.baselines.upsert(fromOff)
      return p
    }
    return { ...p, baselineCode: null }
  }

  return {
    async scanBarcode(input: { barcode: string; method: ScanMethod; userId?: string }) {
      const barcode = normalizeBarcode(input.barcode)
      if (!isValidEan(barcode)) {
        throw new AppError(400, 'INVALID_BARCODE', 'Mã barcode không hợp lệ, vui lòng kiểm tra lại')
      }

      let product = await deps.products.findByBarcode(barcode)
      if (!product) {
        const off = await deps.lookupOff(barcode)
        if (!off.found) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Chưa có dữ liệu cho sản phẩm này')
        product = await deps.products.upsertByBarcode(await ensureBaseline(off.product))
      }

      const view = await evaluate(product)
      if (input.userId) {
        await deps.scans.insert({
          userId: input.userId,
          productId: product.id,
          method: input.method,
          greenScore: view.greenScore?.score ?? null,
          greenGrade: view.greenScore?.grade ?? null,
          methodVersion: METHOD_VERSION,
        })
      }
      return { ...view, saved: Boolean(input.userId) }
    },

    async getProduct(id: string): Promise<ProductView> {
      const product = await deps.products.findById(id)
      if (!product) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Không tìm thấy sản phẩm')
      return evaluate(product)
    },
  }
}

export const scanService = createScanService({
  products: supabaseProductRepo,
  baselines: supabaseBaselineRepo,
  scans: supabaseScanRepo,
  lookupOff: (barcode) => lookupOff(barcode),
})
