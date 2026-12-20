import { describe, expect, it } from 'vitest'
import {
  clampScore,
  confidenceLabel,
  gradeColor,
  SCAN_ERROR_MESSAGES,
  scanErrorKind,
} from '../../src/lib/greenScoreDisplay'

describe('gradeColor', () => {
  it.each([
    ['A+', '#1E7B3C'], ['A', '#3B9B4F'], ['B', '#8DBE3F'], ['C', '#F2C12E'],
    ['D', '#F08C2E'], ['E', '#E25A2B'], ['F', '#C0392B'],
  ] as const)('%s → %s', (grade, color) => expect(gradeColor(grade)).toBe(color))
})

it('confidenceLabel', () => {
  expect(confidenceLabel('high')).toBe('Cao')
  expect(confidenceLabel('medium')).toBe('Trung bình')
  expect(confidenceLabel('low')).toBe('Thấp')
})

it('clampScore kẹp về 0–100', () => {
  expect(clampScore(112)).toBe(100)
  expect(clampScore(-8)).toBe(0)
  expect(clampScore(55.5)).toBe(55.5)
})

describe('scanErrorKind', () => {
  it.each([
    ['INVALID_BARCODE', 'invalid'], ['PRODUCT_NOT_FOUND', 'not_found'], ['LOOKUP_UNAVAILABLE', 'unavailable'],
    ['RATE_LIMITED', 'rate_limited'], ['INTERNAL', 'network'], [undefined, 'network'],
  ] as const)('%s → %s', (code, kind) => expect(scanErrorKind(code)).toBe(kind))
})

it('thông báo lỗi đúng spec mục 5', () => {
  expect(SCAN_ERROR_MESSAGES).toEqual({
    invalid: 'Mã barcode không hợp lệ hoặc không đọc được. Vui lòng quét lại hoặc nhập mã số.',
    not_found: 'Chưa có dữ liệu đánh giá cho sản phẩm này.',
    unavailable: 'Tạm thời không tra cứu được dữ liệu sản phẩm.',
    rate_limited: 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.',
    network: 'Không kết nối được máy chủ. Vui lòng thử lại.',
  })
})
