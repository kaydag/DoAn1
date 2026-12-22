import { useState, type FormEvent } from 'react'
import { isValidEan, normalizeBarcode } from '../../lib/barcode'
import { SCAN_ERROR_MESSAGES } from '../../lib/greenScoreDisplay'
import type { OnBarcode } from './types'

// Nhập tay dãy số barcode; kiểm tra checksum ngay để báo lỗi A1 mà không gọi API
export default function ManualBarcodeInput({ onSubmit, disabled }: { onSubmit: OnBarcode; disabled?: boolean }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const code = normalizeBarcode(value)
    if (!isValidEan(code)) {
      setError(SCAN_ERROR_MESSAGES.invalid)
      return
    }
    setError('')
    onSubmit(code, 'barcode_manual')
  }

  return (
    <form className="scan-card" onSubmit={handleSubmit} noValidate>
      <label className="scan-field">
        Barcode number
        <input
          className="scan-input"
          inputMode="numeric"
          autoComplete="off"
          placeholder="e.g. 8934673123456"
          maxLength={32}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={Boolean(error)}
        />
      </label>
      {error && <p className="scan-input-error" role="alert">{error}</p>}
      <button type="submit" className="scan-button" disabled={disabled}>Look up</button>
    </form>
  )
}
