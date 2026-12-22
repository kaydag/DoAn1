import type { Request, Response } from 'express'
import { AppError } from '../errors.js'
import { scanService } from '../services/scanService.js'
import { getVisionProvider } from '../services/vision/index.js'
import type { ScanMethod } from '../types/product.js'
import { publicProduct } from './productView.js'

export async function scanBarcode(req: Request, res: Response) {
  const { barcode, method } = req.body as { barcode: string; method: ScanMethod }
  const result = await scanService.scanBarcode({ barcode, method, userId: req.user?.id })
  res.json({ ...result, product: publicProduct(result.product) })
}

// Đợt 1 chưa có provider AI → luôn 501. Đợt sau: nhận ảnh qua multer rồi gọi provider.analyze
export async function scanImage(_req: Request, _res: Response) {
  const provider = getVisionProvider()
  if (!provider) throw new AppError(501, 'NOT_IMPLEMENTED', 'Chức năng quét hình ảnh chưa được hỗ trợ')
  throw new AppError(501, 'NOT_IMPLEMENTED', `Provider ${provider.name} chưa được tích hợp`)
}
