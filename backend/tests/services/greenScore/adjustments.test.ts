import { describe, expect, it } from 'vitest'
import { computeAdjustments } from '../../../src/services/greenScore/adjustments.js'
import { LABEL_BONUSES, PACKAGING_MATERIAL_SCORES } from '../../../src/services/greenScore/mappings.js'
import { makeProduct } from '../../helpers.js'

const valueOf = (p: Parameters<typeof computeAdjustments>[0], key: string) =>
  computeAdjustments(p).adjustments.find((a) => a.key === key)?.value

describe('labels', () => {
  it('Nhãn sinh thái VN → +15', () => {
    expect(valueOf(makeProduct({ certifications: ['vn:nhan-sinh-thai-viet-nam'] }), 'labels')).toBe(15)
  })
  it('cộng dồn các nhãn nhưng tối đa +20', () => {
    const p = makeProduct({ certifications: ['en:eu-organic', 'vn:nhan-sinh-thai-viet-nam'] })
    expect(LABEL_BONUSES['en:eu-organic']).toBe(15)
    expect(valueOf(p, 'labels')).toBe(20)
  })
  it('nhãn không có trong bảng → không cộng', () => {
    expect(valueOf(makeProduct({ certifications: ['en:vegan'] }), 'labels')).toBeUndefined()
  })
  it('không có chứng nhận → missing labels', () => {
    expect(computeAdjustments(makeProduct()).missing).toContain('labels')
  })
})

describe('epi', () => {
  it('VN = 50 → 0, không xuất hiện', () => {
    expect(valueOf(makeProduct({ originCountry: 'VN' }), 'epi')).toBeUndefined()
  })
  it('Pháp 93 → round(9.3 − 5) = 4', () => {
    expect(valueOf(makeProduct({ originCountry: 'FR' }), 'epi')).toBe(4)
  })
  it('Thái Lan 0 → −5', () => {
    expect(valueOf(makeProduct({ originCountry: 'TH' }), 'epi')).toBe(-5)
  })
  it('bị bỏ khi đã có bonus nhãn', () => {
    expect(valueOf(makeProduct({ originCountry: 'TH', certifications: ['en:eu-organic'] }), 'epi')).toBeUndefined()
  })
  it('không rõ xuất xứ → missing origin', () => {
    expect(computeAdjustments(makeProduct()).missing).toContain('origin')
  })
})

describe('packaging', () => {
  it('thủy tinh → round(81/10 − 10) = −2', () => {
    expect(PACKAGING_MATERIAL_SCORES['en:glass']).toBe(81)
    expect(valueOf(makeProduct({ packagingMaterials: ['en:glass'] }), 'packaging')).toBe(-2)
  })
  it('vật liệu điểm 0 → −10, không bao giờ dưới −15', () => {
    const v = valueOf(makeProduct({ packagingMaterials: ['en:polystyrene'] }), 'packaging')!
    expect(v).toBe(-10)
    expect(v).toBeGreaterThanOrEqual(-15)
  })
  it('nhiều vật liệu → lấy trung bình', () => {
    // (81 + 92) / 2 = 86.5 → round(8.65 − 10) = −1
    expect(valueOf(makeProduct({ packagingMaterials: ['en:glass', 'en:cardboard'] }), 'packaging')).toBe(-1)
  })
  it('vật liệu không nhận ra → missing packaging', () => {
    const r = computeAdjustments(makeProduct({ packagingMaterials: ['en:unknown-thing'] }))
    expect(r.missing).toContain('packaging')
    expect(r.adjustments.find((a) => a.key === 'packaging')).toBeUndefined()
  })
})

describe('palm_oil', () => {
  it('có dầu cọ không RSPO → −10', () => {
    expect(valueOf(makeProduct({ containsPalmOil: true, palmOilRspo: false }), 'palm_oil')).toBe(-10)
  })
  it('có RSPO → không trừ', () => {
    expect(valueOf(makeProduct({ containsPalmOil: true, palmOilRspo: true }), 'palm_oil')).toBeUndefined()
  })
})

describe('energy_label', () => {
  it.each([[5, 10], [4, 5], [2, -5], [1, -10]])('%d sao → %d', (stars, v) => {
    expect(valueOf(makeProduct({ energyLabelStars: stars }), 'energy_label')).toBe(v)
  })
  it('3 sao → không xuất hiện', () => {
    expect(valueOf(makeProduct({ energyLabelStars: 3 }), 'energy_label')).toBeUndefined()
  })
})

it('mỗi điều chỉnh có reason và source', () => {
  const r = computeAdjustments(makeProduct({ packagingMaterials: ['en:glass'], containsPalmOil: true }))
  for (const a of r.adjustments) {
    expect(a.reason.length).toBeGreaterThan(0)
    expect(a.source.length).toBeGreaterThan(0)
  }
})
