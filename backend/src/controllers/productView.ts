import type { Product } from '../types/product.js'

// Chỉ trả các trường công khai của sản phẩm (spec mục 6.1)
export function publicProduct(p: Product & { rawData?: unknown }) {
  return {
    id: p.id,
    barcode: p.barcode,
    productName: p.productName,
    brand: p.brand,
    size: p.size,
    imageUrl: p.imageUrl,
    originCountry: p.originCountry,
    packagingMaterials: p.packagingMaterials,
    certifications: p.certifications,
    dataSource: p.dataSource,
    verified: p.verified,
  }
}
