import { Router } from 'express'
import { z } from 'zod'
import { listMyScans } from '../controllers/scanHistory.controller.js'
import { requireAuth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'

const router = Router()

const query = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  before: z.iso.datetime({ offset: true }).optional(),
})

router.get('/me', requireAuth, validate({ query }), listMyScans)

export default router
