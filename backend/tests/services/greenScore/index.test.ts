import { describe, expect, it } from 'vitest'
import { computeGreenScore, METHOD_VERSION } from '../../../src/services/greenScore/index.js'
import type { CategoryBaseline } from '../../../src/types/product.js'
import { makeProduct } from '../../helpers.js'

const nonfood = (score: number): CategoryBaseline => ({
  code: 'pefcr:x', kind: 'nonfood', name: 'x', efSingleScore: null, baselineScore: score, source: 'JRC',
})
const food = (ef: number): CategoryBaseline => ({
  code: 'agb:x', kind: 'food', name: 'x', efSingleScore: ef, baselineScore: null, source: 'Agribalyse',
})
// Đủ 3 thông tin để không rơi vào độ tin cậy thấp
const complete = { originCountry: 'VN', certifications: ['en:vegan'], packagingMaterials: ['en:cardboard'] }

describe('computeGreenScore', () => {
  it('dùng điểm OFF có sẵn', () => {
    const r = computeGreenScore(makeProduct({ offEnvironmentalScore: 72 }), null)
    expect(r.greenScore).toMatchObject({
      score: 72, grade: 'B', adjustments: [], confidence: 'high',
      baseline: { value: 72, source: 'Open Food Facts Green-Score' },
    })
  })

  it('điểm OFF ngoài 0–100 vẫn xếp hạng theo điểm gốc', () => {
    expect(computeGreenScore(makeProduct({ offEnvironmentalScore: 112 }), null).greenScore?.grade).toBe('A+')
    expect(computeGreenScore(makeProduct({ offEnvironmentalScore: -8 }), null).greenScore?.grade).toBe('F')
  })

  it('điểm OFF dạng chuỗi "64" → 64', () => {
    const p = makeProduct({ offEnvironmentalScore: '64' as unknown as number })
    expect(computeGreenScore(p, null).greenScore?.score).toBe(64)
  })

  it('điểm OFF không phải số → bỏ qua, dùng điểm nền', () => {
    const p = makeProduct({ offEnvironmentalScore: 'abc' as unknown as number })
    expect(computeGreenScore(p, nonfood(50)).greenScore?.baseline.source).toBe('JRC')
  })

  it('không có điểm nền → greenScore null kèm lý do', () => {
    expect(computeGreenScore(makeProduct(), null)).toEqual({
      greenScore: null, insufficientDataReason: 'Chưa xác định được ngành hàng',
    })
  })

  it('tổng điều chỉnh chặn ở +25', () => {
    // nhãn +20, nhãn năng lượng +10 → 30 → chặn 25
    const p = makeProduct({ certifications: ['en:demeter'], energyLabelStars: 5 })
    expect(computeGreenScore(p, nonfood(50)).greenScore?.score).toBe(75)
  })

  it('điều chỉnh âm không bị chặn', () => {
    // bao bì PS −10, dầu cọ −10 → 30
    const p = makeProduct({ packagingMaterials: ['en:polystyrene'], containsPalmOil: true })
    expect(computeGreenScore(p, nonfood(50)).greenScore?.score).toBe(30)
  })

  it('confidence low khi thiếu ≥ 2 thông tin', () => {
    expect(computeGreenScore(makeProduct({ verified: true }), food(0.1)).greenScore?.confidence).toBe('low')
  })

  it('confidence high cho thực phẩm đã verified, đủ thông tin', () => {
    expect(computeGreenScore(makeProduct({ ...complete, verified: true }), food(0.1)).greenScore?.confidence).toBe('high')
  })

  it('confidence medium cho thực phẩm chưa verified', () => {
    expect(computeGreenScore(makeProduct(complete), food(0.1)).greenScore?.confidence).toBe('medium')
  })

  it('confidence medium cho phi thực phẩm dù verified', () => {
    expect(computeGreenScore(makeProduct({ ...complete, verified: true }), nonfood(50)).greenScore?.confidence).toBe('medium')
  })

  it('methodVersion = "1.0"', () => {
    expect(METHOD_VERSION).toBe('1.0')
    expect(computeGreenScore(makeProduct(), nonfood(50)).greenScore?.methodVersion).toBe('1.0')
  })
})
