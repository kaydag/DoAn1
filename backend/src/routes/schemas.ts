import { z } from 'zod'
import { isValidEan, normalizeBarcode } from '../services/barcode.js'

// Barcode từ người dùng: chuẩn hóa rồi kiểm tra checksum
export const barcodeSchema = z
  .string()
  .max(32)
  .transform(normalizeBarcode)
  .refine(isValidEan, 'Mã barcode không hợp lệ, vui lòng kiểm tra lại')

export const idParams = z.object({ id: z.uuid('Mã không hợp lệ') })
