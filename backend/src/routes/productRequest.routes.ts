import { Router } from 'express'
import { z } from 'zod'
import { createProductRequest } from '../controllers/productRequest.controller.js'
import { requireAuth } from '../middleware/auth.js'
import { productRequestLimiter } from '../middleware/rateLimit.js'
import { validate } from '../middleware/validate.js'
import { barcodeSchema } from './schemas.js'

const router = Router()

const body = z.object({
  barcode: barcodeSchema,
  productName: z.string().trim().max(200).optional(),
  note: z.string().trim().max(1000).optional(),
})

router.post('/', requireAuth, productRequestLimiter, validate({ body }), createProductRequest)

export default router
