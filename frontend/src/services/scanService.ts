import type { Confidence, Grade } from '../lib/greenScoreDisplay'
import { api } from './api'

// Kiểu dữ liệu theo API backend (docs/superpowers/specs/2026-12-20-product-scan-backend-design.md mục 6.1)

export type ScanMethod = 'barcode_camera' | 'barcode_image' | 'barcode_manual'

export interface ScanProduct {
  id: string
  barcode: string | null
  productName: string
  brand: string | null
  size: string | null
  imageUrl: string | null
  originCountry: string | null
  packagingMaterials: string[]
  certifications: string[]
  dataSource: 'manual' | 'openfoodfacts' | 'user_request'
  verified: boolean
}

export interface Adjustment {
  key: string
  value: number
  reason: string
  source: string
}

export interface GreenScore {
  score: number
  grade: Grade
  baseline: { value: number; source: string }
  adjustments: Adjustment[]
  confidence: Confidence
  methodVersion: string
}

export interface ProductView {
  product: ScanProduct
  greenScore: GreenScore | null
  insufficientDataReason: string | null
}

export type ScanResult = ProductView & { saved: boolean }

export function scanBarcode(barcode: string, method: ScanMethod) {
  return api<ScanResult>('/scan/barcode', { method: 'POST', body: JSON.stringify({ barcode, method }) })
}

export function getProduct(id: string) {
  return api<ProductView>(`/products/${encodeURIComponent(id)}`)
}

export async function createProductRequest(input: { barcode: string; productName?: string; note?: string }) {
  await api('/product-requests', { method: 'POST', body: JSON.stringify(input) })
}

// Đánh thức backend trên Render (gói miễn phí ngủ khi không dùng)
export async function wakeBackend() {
  await api('/health')
}
