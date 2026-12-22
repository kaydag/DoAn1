import type { CategoryBaseline } from '../../types/product.js'

// Quy đổi điểm PEF tổng hợp (EF single score, mPt/kg) sang thang 0–100.
// Nguồn: openfoodfacts-server lib/ProductOpener/EnvironmentalScore.pm
// (commit e0e9688a7860efd23a30359b51593c8546d16b1b), hàm compute_environmental_score_agribalyse.
// OFF làm tròn rồi kẹp [0, 100].

const clamp = (v: number) => Math.min(100, Math.max(0, v))

// Thực phẩm: 100 − 20·ln(10x + 1) / ln(2 + 1/(100x⁴))
export function foodBaseline(x: number): number {
  if (x === 0) return 100
  return clamp(Math.round(100 - (20 * Math.log(10 * x + 1)) / Math.log(2 + 1 / (100 * x ** 4))))
}

// Đồ uống và sữa: −36·ln(100x + 1) + 150
export function beverageBaseline(x: number): number {
  return clamp(Math.round(-36 * Math.log(100 * x + 1) + 150))
}

export function baselineFor(b: CategoryBaseline): { value: number; source: string } | null {
  if (b.kind === 'nonfood') {
    return b.baselineScore == null ? null : { value: b.baselineScore, source: b.source }
  }
  if (b.efSingleScore == null) return null
  const value = b.kind === 'beverage' ? beverageBaseline(b.efSingleScore) : foodBaseline(b.efSingleScore)
  return { value, source: b.source }
}
