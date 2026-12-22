// Kiểu dữ liệu của chức năng quét và đánh giá sản phẩm (spec mục 4–6)

export type BaselineKind = 'food' | 'beverage' | 'nonfood'

export interface CategoryBaseline {
  code: string
  kind: BaselineKind
  name: string
  efSingleScore: number | null
  baselineScore: number | null
  source: string
}

export type DataSource = 'manual' | 'openfoodfacts' | 'user_request'

export interface Product {
  id: string
  barcode: string | null
  productName: string
  brand: string | null
  size: string | null
  imageUrl: string | null
  baselineCode: string | null
  originCountry: string | null
  packagingMaterials: string[]
  certifications: string[]
  energyLabelStars: number | null
  containsPalmOil: boolean | null
  palmOilRspo: boolean | null
  offEnvironmentalScore: number | null
  dataSource: DataSource
  verified: boolean
}

export type NewProduct = Omit<Product, 'id'> & { rawData?: unknown }

export type Grade = 'A+' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F'

export type AdjustmentKey = 'labels' | 'epi' | 'packaging' | 'palm_oil' | 'energy_label'

export interface Adjustment {
  key: AdjustmentKey
  value: number
  reason: string
  source: string
}

export type Confidence = 'high' | 'medium' | 'low'

export interface GreenScore {
  score: number
  grade: Grade
  baseline: { value: number; source: string }
  adjustments: Adjustment[]
  confidence: Confidence
  methodVersion: string
}

export interface GreenScoreResult {
  greenScore: GreenScore | null
  insufficientDataReason: string | null
}

export type ScanMethod = 'barcode_camera' | 'barcode_image' | 'barcode_manual' | 'image'
