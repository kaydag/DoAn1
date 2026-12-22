import { supabase } from '../../config/supabase.js'
import { AppError } from '../../errors.js'
import type { NewProduct, Product } from '../../types/product.js'
import type { ProductRepo } from './types.js'

type Row = Record<string, unknown>

export function rowToProduct(r: Row): Product {
  return {
    id: r.id as string,
    barcode: (r.barcode as string | null) ?? null,
    productName: r.product_name as string,
    brand: (r.brand as string | null) ?? null,
    size: (r.size as string | null) ?? null,
    imageUrl: (r.image_url as string | null) ?? null,
    baselineCode: (r.baseline_code as string | null) ?? null,
    originCountry: (r.origin_country as string | null) ?? null,
    packagingMaterials: (r.packaging_materials as string[] | null) ?? [],
    certifications: (r.certifications as string[] | null) ?? [],
    energyLabelStars: (r.energy_label_stars as number | null) ?? null,
    containsPalmOil: (r.contains_palm_oil as boolean | null) ?? null,
    palmOilRspo: (r.palm_oil_rspo as boolean | null) ?? null,
    offEnvironmentalScore: r.off_environmental_score == null ? null : Number(r.off_environmental_score),
    dataSource: r.data_source as Product['dataSource'],
    verified: Boolean(r.verified),
  }
}

const COLUMNS: Record<keyof NewProduct, string> = {
  barcode: 'barcode',
  productName: 'product_name',
  brand: 'brand',
  size: 'size',
  imageUrl: 'image_url',
  baselineCode: 'baseline_code',
  originCountry: 'origin_country',
  packagingMaterials: 'packaging_materials',
  certifications: 'certifications',
  energyLabelStars: 'energy_label_stars',
  containsPalmOil: 'contains_palm_oil',
  palmOilRspo: 'palm_oil_rspo',
  offEnvironmentalScore: 'off_environmental_score',
  dataSource: 'data_source',
  verified: 'verified',
  rawData: 'raw_data',
}

export function productToRow(p: Partial<NewProduct>): Row {
  const row: Row = {}
  for (const [key, column] of Object.entries(COLUMNS)) {
    const value = p[key as keyof NewProduct]
    if (value !== undefined) row[column] = value
  }
  return row
}

const table = () => supabase.from('products')

// Lỗi ràng buộc khi admin ghi dữ liệu → mã lỗi rõ ràng thay vì 500
function mapWriteError(error: { code?: string }): Error {
  if (error.code === '23505') return new AppError(409, 'DUPLICATE_BARCODE', 'Barcode này đã có sản phẩm khác')
  if (error.code === '23503') return new AppError(400, 'INVALID_BASELINE_CODE', 'Mã ngành hàng (baselineCode) không tồn tại')
  return error as Error
}

export const supabaseProductRepo: ProductRepo = {
  async findByBarcode(barcode) {
    const { data, error } = await table().select('*').eq('barcode', barcode).maybeSingle()
    if (error) throw error
    return data ? rowToProduct(data) : null
  },

  async findById(id) {
    const { data, error } = await table().select('*').eq('id', id).maybeSingle()
    if (error) throw error
    return data ? rowToProduct(data) : null
  },

  async upsertByBarcode(p) {
    // ignoreDuplicates: bản ghi có sẵn được giữ nguyên, sau đó đọc lại
    const { error } = await table().upsert(productToRow(p), { onConflict: 'barcode', ignoreDuplicates: true })
    if (error) throw error
    const saved = await this.findByBarcode(p.barcode!)
    if (!saved) throw new Error(`Không đọc lại được sản phẩm ${p.barcode}`)
    return saved
  },

  async search(q, limit, offset) {
    let query = table().select('*').order('updated_at', { ascending: false }).range(offset, offset + limit - 1)
    const term = q.trim()
    if (term) {
      query = /^\d+$/.test(term)
        ? query.eq('barcode', term)
        : query.ilike('product_name', `%${term.replace(/[%_]/g, (c) => `\\${c}`)}%`)
    }
    const { data, error } = await query
    if (error) throw error
    return (data ?? []).map(rowToProduct)
  },

  async create(p) {
    const { data, error } = await table().insert(productToRow(p)).select('*').single()
    if (error) throw mapWriteError(error)
    return rowToProduct(data)
  },

  async update(id, patch) {
    const row = { ...productToRow(patch), updated_at: new Date().toISOString() }
    const { data, error } = await table().update(row).eq('id', id).select('*').maybeSingle()
    if (error) throw mapWriteError(error)
    return data ? rowToProduct(data) : null
  },

  async remove(id) {
    const { data, error } = await table().delete().eq('id', id).select('id')
    if (error) throw error
    return (data ?? []).length > 0
  },
}
