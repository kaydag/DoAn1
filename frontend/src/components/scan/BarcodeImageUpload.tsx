import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import { useState, type ChangeEvent } from 'react'
import { isValidEan, normalizeBarcode } from '../../lib/barcode'
import { SCAN_ERROR_MESSAGES } from '../../lib/greenScoreDisplay'
import type { OnBarcode } from './types'

const READER_ID = 'scan-file-reader'

// Đọc barcode từ ảnh tải lên, ngay trên trình duyệt
export default function BarcodeImageUpload({ onSubmit, disabled }: { onSubmit: OnBarcode; disabled?: boolean }) {
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    setReading(true)
    const reader = new Html5Qrcode(READER_ID, {
      formatsToSupport: [Html5QrcodeSupportedFormats.EAN_13, Html5QrcodeSupportedFormats.EAN_8],
      verbose: false,
    })
    try {
      const code = normalizeBarcode(await reader.scanFile(file, false))
      if (isValidEan(code)) onSubmit(code, 'barcode_image')
      else setError(SCAN_ERROR_MESSAGES.invalid)
    } catch {
      setError('Không đọc được mã vạch trong ảnh. Hãy thử ảnh rõ hơn hoặc nhập mã số.')
    } finally {
      reader.clear()
      setReading(false)
    }
  }

  return (
    <div className="scan-card">
      <label className="scan-field">
        Chọn ảnh mã vạch
        <input
          className="scan-input"
          type="file"
          accept="image/*"
          onChange={handleFile}
          disabled={disabled || reading}
        />
      </label>
      <p className="scan-muted">Chụp rõ, đủ sáng, mã vạch nằm ngang và chiếm phần lớn ảnh.</p>
      {reading && <p className="scan-muted">Đang đọc mã vạch…</p>}
      {error && <p className="scan-input-error" role="alert">{error}</p>}
      <div id={READER_ID} hidden />
    </div>
  )
}
