import { Router } from 'express'
import { getProduct } from '../controllers/product.controller.js'
import { optionalAuth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { idParams } from './schemas.js'

const router = Router()

router.get('/:id', optionalAuth, validate({ params: idParams }), getProduct)

export default router
