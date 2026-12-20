import type { GreenScore, ScanProduct, ScanResult } from '../src/services/scanService'

export function makeScanProduct(o: Partial<ScanProduct> = {}): ScanProduct {
  return {
    id: 'p1',
    barcode: '4006381333931',
    productName: 'Sữa tươi',
    brand: 'Vinamilk',
    size: '180 ml',
    imageUrl: null,
    originCountry: 'VN',
    packagingMaterials: [],
    certifications: [],
    dataSource: 'manual',
    verified: true,
    ...o,
  }
}

export function makeGreenScore(o: Partial<GreenScore> = {}): GreenScore {
  return {
    score: 62,
    grade: 'B',
    baseline: { value: 64, source: 'Agribalyse 3.2' },
    adjustments: [{ key: 'packaging', value: -2, reason: 'Bao bì: thủy tinh', source: 'OFF fr_packaging_materials.csv' }],
    confidence: 'medium',
    methodVersion: '1.0',
    ...o,
  }
}

export function makeScanResult(o: Partial<ScanResult> = {}): ScanResult {
  return { product: makeScanProduct(), greenScore: makeGreenScore(), insufficientDataReason: null, saved: false, ...o }
}
