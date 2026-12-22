import { Router } from 'express'
import { z } from 'zod'
import { scanBarcode, scanImage } from '../controllers/scan.controller.js'
import { optionalAuth } from '../middleware/auth.js'
import { scanLimiter } from '../middleware/rateLimit.js'
import { validate } from '../middleware/validate.js'

const router = Router()

const barcodeBody = z.object({
  // Kiểm tra checksum ở service để trả mã INVALID_BARCODE (luồng A1)
  barcode: z.string().min(1, 'Thiếu mã barcode').max(32),
  method: z.enum(['barcode_camera', 'barcode_image', 'barcode_manual'], 'Phương thức quét không hợp lệ'),
})

router.post('/barcode', scanLimiter, optionalAuth, validate({ body: barcodeBody }), scanBarcode)
router.post('/image', scanLimiter, optionalAuth, scanImage)

export default router
