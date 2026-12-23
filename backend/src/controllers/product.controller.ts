import type { Request, Response } from 'express'
import { scanService } from '../services/scanService.js'
import { publicProduct } from './productView.js'

export async function getProduct(req: Request, res: Response) {
  const view = await scanService.getProduct(req.params.id as string)
  res.json({ ...view, product: publicProduct(view.product) })
}
