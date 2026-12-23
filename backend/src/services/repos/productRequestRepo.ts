import { supabase } from '../../config/supabase.js'
import { AppError } from '../../errors.js'
import type { ProductRequest, ProductRequestRepo } from './types.js'

const UNIQUE_VIOLATION = '23505'

function rowToRequest(r: Record<string, unknown>): ProductRequest {
  return {
    id: r.id as string,
    userId: r.user_id as string,
    barcode: r.barcode as string,
    productName: (r.product_name as string | null) ?? null,
    note: (r.note as string | null) ?? null,
    status: r.status as ProductRequest['status'],
    createdAt: r.created_at as string,
    reviewedBy: (r.reviewed_by as string | null) ?? null,
    reviewedAt: (r.reviewed_at as string | null) ?? null,
  }
}

const table = () => supabase.from('product_requests')

export const supabaseProductRequestRepo: ProductRequestRepo = {
  async create(r) {
    const { data, error } = await table()
      .insert({ user_id: r.userId, barcode: r.barcode, product_name: r.productName ?? null, note: r.note ?? null })
      .select('*')
      .single()
    if (error?.code === UNIQUE_VIOLATION) {
      throw new AppError(409, 'DUPLICATE_REQUEST', 'Bạn đã gửi yêu cầu cho sản phẩm này')
    }
    if (error) throw error
    return rowToRequest(data)
  },

  async list(status) {
    let query = table().select('*').order('created_at', { ascending: false })
    if (status) query = query.eq('status', status)
    const { data, error } = await query
    if (error) throw error
    return (data ?? []).map(rowToRequest)
  },

  async review(id, status, reviewerId) {
    const { data, error } = await table()
      .update({ status, reviewed_by: reviewerId, reviewed_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .maybeSingle()
    if (error) throw error
    return data ? rowToRequest(data) : null
  },
}
