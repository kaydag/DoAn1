import { beforeEach, expect, it, vi } from 'vitest'

let dbError: { code: string; message: string } | null = null
const result = async () => ({ data: null, error: dbError })

// Chuỗi gọi supabase-js tối giản cho create() và update()
vi.mock('../../src/config/supabase.js', () => ({
  supabase: {
    from: () => ({
      insert: () => ({ select: () => ({ single: result }) }),
      update: () => ({ eq: () => ({ select: () => ({ maybeSingle: result }) }) }),
    }),
  },
}))

const { supabaseProductRepo } = await import('../../src/services/repos/productRepo.js')
const { makeProduct } = await import('../helpers.js')
const { id, ...newProduct } = makeProduct()

beforeEach(() => {
  dbError = null
})

it('create trùng barcode → 409 DUPLICATE_BARCODE', async () => {
  dbError = { code: '23505', message: 'duplicate key' }
  await expect(supabaseProductRepo.create(newProduct)).rejects.toMatchObject({ status: 409, code: 'DUPLICATE_BARCODE' })
})

it('update với baselineCode không tồn tại → 400 INVALID_BASELINE_CODE', async () => {
  dbError = { code: '23503', message: 'foreign key' }
  await expect(supabaseProductRepo.update(id, { baselineCode: 'agb:nope' })).rejects.toMatchObject({
    status: 400, code: 'INVALID_BASELINE_CODE',
  })
})

it('lỗi khác vẫn ném nguyên', async () => {
  dbError = { code: '42P01', message: 'relation missing' }
  await expect(supabaseProductRepo.create(newProduct)).rejects.toMatchObject({ code: '42P01' })
})
