import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import { useEffect, useRef } from 'react'
import { isValidEan, normalizeBarcode } from '../../lib/barcode'
import type { OnBarcode } from './types'

const READER_ID = 'scan-camera-reader'

type Props = { onSubmit: OnBarcode; onUnavailable: () => void; paused?: boolean }

// Quét barcode bằng camera. Chỉ nhận mã khi 2 lần đọc liên tiếp ra cùng một mã hợp lệ.
export default function CameraScanner({ onSubmit, onUnavailable, paused }: Props) {
  // Ref để callback của thư viện luôn thấy props mới nhất mà không phải khởi động lại camera
  const latest = useRef({ onSubmit, onUnavailable, paused })
  useEffect(() => {
    latest.current = { onSubmit, onUnavailable, paused }
  })

  useEffect(() => {
    let cancelled = false
    let started = false
    let lastCode = ''
    const scanner = new Html5Qrcode(READER_ID, {
      formatsToSupport: [Html5QrcodeSupportedFormats.EAN_13, Html5QrcodeSupportedFormats.EAN_8],
      verbose: false,
    })

    const onDecode = (text: string) => {
      const code = normalizeBarcode(text)
      if (!isValidEan(code) || latest.current.paused) {
        lastCode = ''
        return
      }
      if (code === lastCode) {
        lastCode = ''
        latest.current.onSubmit(code, 'barcode_camera')
      } else {
        lastCode = code
      }
    }

    async function startCamera() {
      try {
        const cameras = await Html5Qrcode.getCameras()
        if (cancelled) return
        if (cameras.length === 0) throw new Error('Không có camera')
        await scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 260, height: 160 } }, onDecode, () => {})
        started = true
        // Rời trang trong lúc đang khởi động camera → dừng ngay
        if (cancelled) await scanner.stop().catch(() => {})
      } catch {
        if (!cancelled) latest.current.onUnavailable()
      }
    }

    startCamera()
    return () => {
      cancelled = true
      if (started) scanner.stop().catch(() => {})
    }
  }, [])

  return (
    <div className="scan-card">
      <div id={READER_ID} className="scan-camera" />
      <p className="scan-muted">Đưa mã vạch vào giữa khung hình và giữ yên trong giây lát.</p>
    </div>
  )
}
