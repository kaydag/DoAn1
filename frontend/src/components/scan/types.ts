import type { ScanMethod } from '../../services/scanService'

// Mỗi cách nhập trả về một dãy số barcode đã chuẩn hóa và hợp lệ
export type OnBarcode = (barcode: string, method: ScanMethod) => void
