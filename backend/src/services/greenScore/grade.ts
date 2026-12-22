import type { Grade } from '../../types/product.js'

// Thang hạng A+ → F của Open Food Facts (EnvironmentalScore.pm, commit e0e9688), so trên điểm gốc
const THRESHOLDS: Array<[number, Grade]> = [
  [90, 'A+'],
  [75, 'A'],
  [60, 'B'],
  [45, 'C'],
  [30, 'D'],
  [15, 'E'],
]

export function gradeFor(score: number): Grade {
  return THRESHOLDS.find(([min]) => score >= min)?.[1] ?? 'F'
}
