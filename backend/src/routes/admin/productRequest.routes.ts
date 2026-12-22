import { Router } from 'express'
import { z } from 'zod'
import { listProductRequests, reviewProductRequest } from '../../controllers/admin/productRequest.controller.js'
import { validate } from '../../middleware/validate.js'
import { idParams } from '../schemas.js'

const router = Router()

const listQuery = z.object({ status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional() })
const reviewBody = z.object({ status: z.enum(['APPROVED', 'REJECTED'], 'Trạng thái không hợp lệ') })

router.get('/', validate({ query: listQuery }), listProductRequests)
router.patch('/:id', validate({ params: idParams, body: reviewBody }), reviewProductRequest)

export default router
