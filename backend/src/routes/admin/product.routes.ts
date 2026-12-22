import { Router } from 'express'
import { z } from 'zod'
import {
  createProduct,
  deleteProduct,
  searchProducts,
  updateProduct,
} from '../../controllers/admin/product.controller.js'
import { validate } from '../../middleware/validate.js'
import { barcodeSchema, idParams } from '../schemas.js'

const router = Router()

const tag = z.string().trim().min(1).max(100)
const productFields = {
  barcode: barcodeSchema.nullable(),
  productName: z.string().trim().min(1, 'Thiếu tên sản phẩm').max(200),
  brand: z.string().trim().max(100).nullable(),
  size: z.string().trim().max(50).nullable(),
  imageUrl: z.url().nullable(),
  baselineCode: z.string().trim().max(100).nullable(),
  originCountry: z.string().trim().length(2, 'Mã nước gồm 2 chữ cái (ISO)').toUpperCase().nullable(),
  packagingMaterials: z.array(tag).max(20),
  certifications: z.array(tag).max(20),
  energyLabelStars: z.number().int().min(1).max(5).nullable(),
  containsPalmOil: z.boolean().nullable(),
  palmOilRspo: z.boolean().nullable(),
  verified: z.boolean(),
}

// Tạo mới: trường không gửi lấy mặc định; sản phẩm do admin nhập coi như đã kiểm chứng
const createBody = z.object({
  ...productFields,
  barcode: productFields.barcode.default(null),
  brand: productFields.brand.default(null),
  size: productFields.size.default(null),
  imageUrl: productFields.imageUrl.default(null),
  baselineCode: productFields.baselineCode.default(null),
  originCountry: productFields.originCountry.default(null),
  packagingMaterials: productFields.packagingMaterials.default([]),
  certifications: productFields.certifications.default([]),
  energyLabelStars: productFields.energyLabelStars.default(null),
  containsPalmOil: productFields.containsPalmOil.default(null),
  palmOilRspo: productFields.palmOilRspo.default(null),
  verified: productFields.verified.default(true),
}).transform((p) => ({ ...p, offEnvironmentalScore: null, dataSource: 'manual' as const }))

const updateBody = z.object(productFields).partial()

const searchQuery = z.object({
  q: z.string().trim().max(100).default(''),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
})

router.get('/', validate({ query: searchQuery }), searchProducts)
router.post('/', validate({ body: createBody }), createProduct)
router.patch('/:id', validate({ params: idParams, body: updateBody }), updateProduct)
router.delete('/:id', validate({ params: idParams }), deleteProduct)

export default router
