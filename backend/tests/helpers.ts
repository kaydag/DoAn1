import type { Product } from '../src/types/product.js'

export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: '00000000-0000-0000-0000-000000000001',
    barcode: '4006381333931',
    productName: 'Sản phẩm thử',
    brand: null,
    size: null,
    imageUrl: null,
    baselineCode: null,
    originCountry: null,
    packagingMaterials: [],
    certifications: [],
    energyLabelStars: null,
    containsPalmOil: null,
    palmOilRspo: null,
    offEnvironmentalScore: null,
    dataSource: 'manual',
    verified: false,
    ...overrides,
  }
}
