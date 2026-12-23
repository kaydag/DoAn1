import { Router } from 'express'
import { requireAdmin, requireAuth } from '../../middleware/auth.js'
import productRouter from './product.routes.js'
import productRequestRouter from './productRequest.routes.js'

// Mọi API admin: đăng nhập + profiles.role = 'admin'
const router = Router()

router.use(requireAuth, requireAdmin)
router.use('/products', productRouter)
router.use('/product-requests', productRequestRouter)

export default router
