import type { Adjustment, Product } from '../../types/product.js'
import {
  COUNTRY_EPI,
  ENERGY_LABEL_BONUS,
  EPI_SOURCE,
  LABEL_BONUSES,
  LABELS_SOURCE,
  MATERIAL_NAMES_EN,
  MAX_LABEL_BONUS,
  MIN_PACKAGING_ADJUSTMENT,
  PACKAGING_MATERIAL_SCORES,
  PACKAGING_SOURCE,
  PALM_OIL_MALUS,
  PALM_OIL_SOURCE,
  TEAM_LABELS,
  TEAM_SOURCE,
} from './mappings.js'

export type MissingInfo = 'packaging' | 'labels' | 'origin'

// Các điều chỉnh cộng/trừ trên điểm nền (spec mục 5.3). Hàm thuần, không gọi DB hay mạng.
export function computeAdjustments(p: Product): { adjustments: Adjustment[]; missing: MissingInfo[] } {
  const adjustments: Adjustment[] = []
  const missing: MissingInfo[] = []

  // Nhãn: cộng dồn rồi chặn ở 20 (như OFF)
  const labels = p.certifications.filter((c) => LABEL_BONUSES[c] !== undefined)
  const labelSum = Math.min(MAX_LABEL_BONUS, labels.reduce((s, c) => s + LABEL_BONUSES[c], 0))
  if (p.certifications.length === 0) missing.push('labels')
  if (labelSum > 0) {
    const usesTeam = labels.some((c) => TEAM_LABELS.has(c))
    adjustments.push({
      key: 'labels',
      value: labelSum,
      reason: `Labels and certifications: ${labels.join(', ')}`,
      source: usesTeam ? `${LABELS_SOURCE}; ${TEAM_SOURCE}` : LABELS_SOURCE,
    })
  }

  // Chính sách môi trường của nước xuất xứ: chỉ khi không có bonus nhãn
  const epi = p.originCountry ? COUNTRY_EPI[p.originCountry] : undefined
  if (epi === undefined) missing.push('origin')
  else if (labelSum === 0) {
    const value = Math.round(epi / 10 - 5)
    if (value !== 0) {
      adjustments.push({ key: 'epi', value, reason: `Environmental policy in the country of origin (${p.originCountry})`, source: EPI_SOURCE })
    }
  }

  // Bao bì: trung bình điểm vật liệu → round(score/10 − 10), tối thiểu −15
  const materials = p.packagingMaterials.filter((m) => PACKAGING_MATERIAL_SCORES[m] !== undefined)
  if (materials.length === 0) missing.push('packaging')
  else {
    const avg = materials.reduce((s, m) => s + PACKAGING_MATERIAL_SCORES[m], 0) / materials.length
    const value = Math.max(MIN_PACKAGING_ADJUSTMENT, Math.round(avg / 10 - 10))
    if (value !== 0) {
      adjustments.push({
        key: 'packaging',
        value,
        reason: `Packaging: ${materials.map((m) => MATERIAL_NAMES_EN[m] ?? m.replace(/^en:/, '')).join(', ')}`,
        source: `${PACKAGING_SOURCE}; material scores averaged by ${TEAM_SOURCE}`,
      })
    }
  }

  // Dầu cọ không có chứng nhận RSPO
  if (p.containsPalmOil === true && p.palmOilRspo !== true) {
    adjustments.push({ key: 'palm_oil', value: PALM_OIL_MALUS, reason: 'Contains palm oil without RSPO certification', source: PALM_OIL_SOURCE })
  }

  // Nhãn năng lượng
  if (p.energyLabelStars != null) {
    const value = ENERGY_LABEL_BONUS[p.energyLabelStars] ?? 0
    if (value !== 0) {
      adjustments.push({ key: 'energy_label', value, reason: `Energy rating: ${p.energyLabelStars} stars`, source: TEAM_SOURCE })
    }
  }

  return { adjustments, missing }
}
