import { describe, expect, it } from 'vitest'
import { baselineFor, beverageBaseline, foodBaseline } from '../../../src/services/greenScore/baseline.js'
import { gradeFor } from '../../../src/services/greenScore/grade.js'
import type { CategoryBaseline } from '../../../src/types/product.js'

const base = (o: Partial<CategoryBaseline>): CategoryBaseline => ({
  code: 'x', kind: 'food', name: 'x', efSingleScore: null, baselineScore: null, source: 'nguồn thử', ...o,
})

describe('foodBaseline', () => {
  it('x = 0 → 100', () => expect(foodBaseline(0)).toBe(100))
  it('x = 1 → theo công thức OFF, làm tròn', () => {
    expect(foodBaseline(1)).toBe(Math.round(100 - (20 * Math.log(11)) / Math.log(2 + 1 / 100)))
  })
  it('x rất lớn → kẹp về 0', () => expect(foodBaseline(1000)).toBe(0))
})

describe('beverageBaseline', () => {
  it('x = 0 → 150 kẹp về 100', () => expect(beverageBaseline(0)).toBe(100))
  it('x = 0.1 → ≈ 64', () => expect(beverageBaseline(0.1)).toBe(Math.round(-36 * Math.log(11) + 150)))
  it('x = 1 → âm, kẹp về 0', () => expect(beverageBaseline(1)).toBe(0))
})

describe('baselineFor', () => {
  it('nonfood dùng baselineScore', () => {
    expect(baselineFor(base({ kind: 'nonfood', baselineScore: 42 }))).toEqual({ value: 42, source: 'nguồn thử' })
  })
  it('food thiếu efSingleScore → null', () => expect(baselineFor(base({ kind: 'food' }))).toBeNull())
  it('beverage dùng công thức đồ uống', () => {
    expect(baselineFor(base({ kind: 'beverage', efSingleScore: 0.1 }))?.value).toBe(beverageBaseline(0.1))
  })
})

describe('gradeFor', () => {
  it.each([
    [90, 'A+'], [89.9, 'A'], [75, 'A'], [60, 'B'], [45, 'C'], [30, 'D'], [15, 'E'], [14.9, 'F'], [120, 'A+'], [-5, 'F'],
  ])('%d → %s', (score, grade) => expect(gradeFor(score)).toBe(grade))
})
