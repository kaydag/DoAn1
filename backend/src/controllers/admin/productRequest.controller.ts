import type { Request, Response } from 'express'
import { AppError } from '../../errors.js'
import { supabaseProductRequestRepo } from '../../services/repos/productRequestRepo.js'
import type { RequestStatus } from '../../services/repos/types.js'

export async function listProductRequests(_req: Request, res: Response) {
  const { status } = res.locals.query as { status?: RequestStatus }
  res.json({ items: await supabaseProductRequestRepo.list(status) })
}

export async function reviewProductRequest(req: Request, res: Response) {
  const { status } = req.body as { status: 'APPROVED' | 'REJECTED' }
  const reviewed = await supabaseProductRequestRepo.review(req.params.id as string, status, req.user!.id)
  if (!reviewed) throw new AppError(404, 'REQUEST_NOT_FOUND', 'Không tìm thấy yêu cầu')
  res.json(reviewed)
}
