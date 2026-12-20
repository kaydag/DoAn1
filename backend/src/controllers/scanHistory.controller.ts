import type { Request, Response } from 'express'
import { supabaseScanRepo } from '../services/repos/scanRepo.js'

export async function listMyScans(req: Request, res: Response) {
  const { limit, before } = res.locals.query as { limit: number; before?: string }
  res.json({ items: await supabaseScanRepo.listByUser(req.user!.id, limit, before) })
}
