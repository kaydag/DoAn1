import type { Request, Response } from 'express'
import { supabaseProductRequestRepo } from '../services/repos/productRequestRepo.js'

export async function createProductRequest(req: Request, res: Response) {
  const { barcode, productName, note } = req.body as { barcode: string; productName?: string; note?: string }
  const created = await supabaseProductRequestRepo.create({ userId: req.user!.id, barcode, productName, note })
  res.status(201).json(created)
}
