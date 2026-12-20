import { AppError } from '../errors.js'
import type { GreenScoreResult, Product, ScanMethod } from '../types/product.js'
import { isValidEan, normalizeBarcode } from './barcode.js'
import { computeGreenScore, METHOD_VERSION } from './greenScore/index.js'
import { lookupOff, type OffLookup } from './openFoodFacts.js'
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
        product = await deps.products.upsertByBarcode(off.product)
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
