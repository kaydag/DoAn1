import type { CategoryBaseline, Grade, NewProduct, Product, ScanMethod } from '../../types/product.js'

// Interface truy cập dữ liệu: service phụ thuộc vào đây, test thay bằng bản giả
export interface ProductRepo {
  findByBarcode(barcode: string): Promise<Product | null>
  findById(id: string): Promise<Product | null>
  // Trùng barcode (2 người quét cùng lúc) → trả bản ghi đã có, không lỗi
  upsertByBarcode(p: NewProduct): Promise<Product>
  search(q: string, limit: number, offset: number): Promise<Product[]>
  create(p: NewProduct): Promise<Product>
  update(id: string, patch: Partial<NewProduct>): Promise<Product | null>
  remove(id: string): Promise<boolean>
}

export interface BaselineRepo {
  findByCode(code: string): Promise<CategoryBaseline | null>
  upsert(b: CategoryBaseline): Promise<void>
}

export interface ScanRecord {
  id: string
  scannedAt: string
  method: ScanMethod
  greenScore: number | null
  greenGrade: Grade | null
  product: Pick<Product, 'id' | 'productName' | 'brand' | 'imageUrl'>
}

export interface ScanRepo {
  insert(s: {
    userId: string
    productId: string
    method: ScanMethod
    greenScore: number | null
    greenGrade: Grade | null
    methodVersion: string
  }): Promise<void>
  listByUser(userId: string, limit: number, before?: string): Promise<ScanRecord[]>
}

export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface ProductRequest {
  id: string
  userId: string
  barcode: string
  productName: string | null
  note: string | null
  status: RequestStatus
  createdAt: string
  reviewedBy: string | null
  reviewedAt: string | null
}

export interface ProductRequestRepo {
  // Đã có yêu cầu PENDING cùng người dùng + barcode → AppError 409 DUPLICATE_REQUEST
  create(r: { userId: string; barcode: string; productName?: string; note?: string }): Promise<ProductRequest>
  list(status?: RequestStatus): Promise<ProductRequest[]>
  review(id: string, status: 'APPROVED' | 'REJECTED', reviewerId: string): Promise<ProductRequest | null>
}
