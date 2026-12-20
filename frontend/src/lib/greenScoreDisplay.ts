// Hiển thị chỉ số xanh và thông báo lỗi quét (spec frontend mục 5, 6)

export type Grade = 'A+' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F'
export type Confidence = 'high' | 'medium' | 'low'

const GRADE_COLORS: Record<Grade, string> = {
  'A+': '#1E7B3C',
  A: '#3B9B4F',
  B: '#8DBE3F',
  C: '#F2C12E',
  D: '#F08C2E',
  E: '#E25A2B',
  F: '#C0392B',
}

export function gradeColor(grade: Grade): string {
  return GRADE_COLORS[grade]
}

const CONFIDENCE_LABELS: Record<Confidence, string> = { high: 'Cao', medium: 'Trung bình', low: 'Thấp' }

export function confidenceLabel(confidence: Confidence): string {
  return CONFIDENCE_LABELS[confidence]
}

// Điểm gốc có thể > 100 hoặc < 0; chỉ kẹp khi vẽ
export function clampScore(score: number): number {
  return Math.min(100, Math.max(0, score))
}

export type ScanErrorKind = 'invalid' | 'not_found' | 'unavailable' | 'rate_limited' | 'network'

const ERROR_KINDS: Record<string, ScanErrorKind> = {
  INVALID_BARCODE: 'invalid',
  PRODUCT_NOT_FOUND: 'not_found',
  LOOKUP_UNAVAILABLE: 'unavailable',
  RATE_LIMITED: 'rate_limited',
}

export function scanErrorKind(code: string | undefined): ScanErrorKind {
  return (code && ERROR_KINDS[code]) || 'network'
}

export const SCAN_ERROR_MESSAGES: Record<ScanErrorKind, string> = {
  invalid: 'Mã barcode không hợp lệ hoặc không đọc được. Vui lòng quét lại hoặc nhập mã số.',
  not_found: 'Chưa có dữ liệu đánh giá cho sản phẩm này.',
  unavailable: 'Tạm thời không tra cứu được dữ liệu sản phẩm.',
  rate_limited: 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.',
  network: 'Không kết nối được máy chủ. Vui lòng thử lại.',
}
