import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { beverageBaseline, foodBaseline } from '../../../src/services/greenScore/baseline.js'

// Dữ liệu thật lấy từ Open Food Facts (ecoscore_data.agribalyse) bằng `npm run check:off <barcode>`:
// điểm nền tự tính phải khớp điểm OFF công bố (sai số ≤ 1)
const dir = join(import.meta.dirname, '../../fixtures/off')
const fixtures = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf-8')) as {
    barcode: string; name: string; ef_total: number; score: number; is_beverage: number
  })

describe('đối chiếu điểm nền với Open Food Facts', () => {
  it('có ít nhất 1 thực phẩm và 1 đồ uống', () => {
    expect(fixtures.some((f) => f.is_beverage === 1)).toBe(true)
    expect(fixtures.some((f) => f.is_beverage === 0)).toBe(true)
  })

  it.each(fixtures.map((f) => [f.barcode, f.name, f] as const))('%s (%s)', (_b, _n, f) => {
    const ours = f.is_beverage === 1 ? beverageBaseline(f.ef_total) : foodBaseline(f.ef_total)
    expect(Math.abs(ours - f.score)).toBeLessThanOrEqual(1)
  })
})
