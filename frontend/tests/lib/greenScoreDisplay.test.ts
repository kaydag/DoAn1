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
  expect(confidenceLabel('high')).toBe('High')
  expect(confidenceLabel('medium')).toBe('Medium')
  expect(confidenceLabel('low')).toBe('Low')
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
    invalid: 'Invalid barcode or unreadable image. Scan again or enter the number manually.',
    not_found: 'No rating data is available for this product yet.',
    unavailable: 'Product lookup is temporarily unavailable.',
    rate_limited: 'Too many requests. Please try again in a few minutes.',
    network: 'Could not connect to the server. Please try again.',
  })
})
