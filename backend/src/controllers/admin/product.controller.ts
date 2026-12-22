import type { Request, Response } from 'express'
import { AppError } from '../../errors.js'
import { supabaseProductRepo } from '../../services/repos/productRepo.js'
import type { NewProduct } from '../../types/product.js'

const notFound = () => new AppError(404, 'PRODUCT_NOT_FOUND', 'Không tìm thấy sản phẩm')

export async function searchProducts(_req: Request, res: Response) {
  const { q, limit, offset } = res.locals.query as { q: string; limit: number; offset: number }
  res.json({ items: await supabaseProductRepo.search(q, limit, offset) })
}

export async function createProduct(req: Request, res: Response) {
  res.status(201).json(await supabaseProductRepo.create(req.body as NewProduct))
}

export async function updateProduct(req: Request, res: Response) {
  const updated = await supabaseProductRepo.update(req.params.id as string, req.body as Partial<NewProduct>)
  if (!updated) throw notFound()
  res.json(updated)
}

export async function deleteProduct(req: Request, res: Response) {
  if (!(await supabaseProductRepo.remove(req.params.id as string))) throw notFound()
  res.status(204).end()
}
