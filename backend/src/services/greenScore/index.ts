import type { CategoryBaseline, Confidence, GreenScoreResult, Product } from '../../types/product.js'
import { computeAdjustments } from './adjustments.js'
import { baselineFor } from './baseline.js'
import { gradeFor } from './grade.js'

// Tăng khi đổi công thức và cập nhật spec mục 5
export const METHOD_VERSION = '1.0'

// OFF chặn tổng các điều chỉnh (cộng và trừ gộp lại) ở +25 — EnvironmentalScore.pm, commit e0e9688
const MAX_TOTAL_ADJUSTMENT = 25

export function computeGreenScore(p: Product, baseline: CategoryBaseline | null): GreenScoreResult {
  const offScore = p.offEnvironmentalScore == null ? NaN : Number(p.offEnvironmentalScore)
  if (Number.isFinite(offScore)) {
    return {
      greenScore: {
        score: offScore,
        grade: gradeFor(offScore),
        baseline: { value: offScore, source: 'Open Food Facts Green-Score' },
        adjustments: [],
        confidence: 'high',
        methodVersion: METHOD_VERSION,
      },
      insufficientDataReason: null,
    }
  }

  const base = baseline ? baselineFor(baseline) : null
  if (!base) return { greenScore: null, insufficientDataReason: 'Chưa xác định được ngành hàng' }

  const { adjustments, missing } = computeAdjustments(p)
  const total = Math.min(MAX_TOTAL_ADJUSTMENT, adjustments.reduce((s, a) => s + a.value, 0))
  const score = Math.round((base.value + total) * 10) / 10

  let confidence: Confidence = 'medium'
  if (missing.length >= 2) confidence = 'low'
  else if (baseline!.kind !== 'nonfood' && p.verified) confidence = 'high'

  return {
    greenScore: { score, grade: gradeFor(score), baseline: base, adjustments, confidence, methodVersion: METHOD_VERSION },
    insufficientDataReason: null,
  }
}
