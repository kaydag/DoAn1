import { supabase } from '../../config/supabase.js'
import type { ScanRepo } from './types.js'

export const supabaseScanRepo: ScanRepo = {
  async insert(s) {
    const { error } = await supabase.from('product_scans').insert({
      user_id: s.userId,
      product_id: s.productId,
      method: s.method,
      green_score: s.greenScore,
      green_grade: s.greenGrade,
      method_version: s.methodVersion,
    })
    if (error) throw error
  },

  async listByUser(userId, limit, before) {
    let query = supabase
      .from('product_scans')
      .select('id, scanned_at, method, green_score, green_grade, products (id, product_name, brand, image_url)')
      .eq('user_id', userId)
      .order('scanned_at', { ascending: false })
      .limit(limit)
    if (before) query = query.lt('scanned_at', before)
    const { data, error } = await query
    if (error) throw error
    return (data ?? []).map((r) => {
      const p = (Array.isArray(r.products) ? r.products[0] : r.products) as Record<string, string | null>
      return {
        id: r.id,
        scannedAt: r.scanned_at,
        method: r.method,
        greenScore: r.green_score == null ? null : Number(r.green_score),
        greenGrade: r.green_grade,
        product: { id: p.id!, productName: p.product_name!, brand: p.brand, imageUrl: p.image_url },
      }
    })
  },
}
