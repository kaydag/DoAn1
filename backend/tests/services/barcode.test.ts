import { describe, expect, it } from 'vitest'
import { isValidEan, normalizeBarcode } from '../../src/services/barcode.js'

describe('isValidEan', () => {
  it('EAN-13 hợp lệ', () => expect(isValidEan('4006381333931')).toBe(true))
  it('EAN-13 sai checksum', () => expect(isValidEan('4006381333932')).toBe(false))
  it('EAN-8 hợp lệ', () => expect(isValidEan('96385074')).toBe(true))
  it('EAN-8 sai checksum', () => expect(isValidEan('96385075')).toBe(false))
  it('sai độ dài', () => expect(isValidEan('40063813339')).toBe(false))
  it('có chữ cái', () => expect(isValidEan('40063813339a1')).toBe(false))
})

describe('normalizeBarcode', () => {
  it('bỏ khoảng trắng và gạch nối', () => {
    expect(normalizeBarcode(' 4006 381-333931 ')).toBe('4006381333931')
  })
})
