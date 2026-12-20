import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import BarcodeImageUpload from '../components/scan/BarcodeImageUpload'
import CameraScanner from '../components/scan/CameraScanner'
import ManualBarcodeInput from '../components/scan/ManualBarcodeInput'
import PublicHeader from '../components/scan/PublicHeader'
import ScanErrorPanel from '../components/scan/ScanErrorPanel'
import { BarcodeInputTabs, ScanMethodTabs, type BarcodeInput } from '../components/scan/ScanMethodTabs'
import { useAuth } from '../contexts/AuthContext'
import { scanErrorKind, type ScanErrorKind } from '../lib/greenScoreDisplay'
import { ApiError } from '../services/api'
import { scanBarcode, wakeBackend, type ScanMethod } from '../services/scanService'
import '../styles/Scan.css'

const WAKE_NOTICE_DELAY_MS = 3000

type LastScan = { barcode: string; method: ScanMethod }

// Trang quét công khai: khách và người đã đăng nhập đều dùng được
export default function ScanPage() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const [input, setInput] = useState<BarcodeInput>('camera')
  const [cameraAvailable, setCameraAvailable] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<{ kind: ScanErrorKind; last: LastScan } | null>(null)
  const [waking, setWaking] = useState(false)
  // Chặn gửi trùng ngay lập tức (state chưa kịp cập nhật khi camera đọc liên tiếp)
  const inFlight = useRef(false)

  // Đánh thức backend trên Render; chỉ báo khi chậm hơn 3 giây
  useEffect(() => {
    let done = false
    const timer = setTimeout(() => !done && setWaking(true), WAKE_NOTICE_DELAY_MS)
    wakeBackend()
      .catch(() => {})
      .finally(() => {
        done = true
        clearTimeout(timer)
        setWaking(false)
      })
    return () => {
      done = true
      clearTimeout(timer)
    }
  }, [])

  async function handleBarcode(barcode: string, method: ScanMethod) {
    if (inFlight.current) return
    inFlight.current = true
    setSubmitting(true)
    setError(null)
    try {
      const result = await scanBarcode(barcode, method)
      navigate(`/scan/products/${result.product.id}`, { state: { result } })
    } catch (err) {
      setError({ kind: scanErrorKind(err instanceof ApiError ? err.code : undefined), last: { barcode, method } })
    } finally {
      inFlight.current = false
      setSubmitting(false)
    }
  }

  function handleCameraUnavailable() {
    setCameraAvailable(false)
    setInput((current) => (current === 'camera' ? 'upload' : current))
  }

  return (
    <div className="scan-page">
      <PublicHeader />
      <main className="scan-main">
        <h1 className="scan-title">Quét & đánh giá sản phẩm</h1>
        <p className="scan-muted">Quét mã vạch để xem thông tin và chỉ số xanh của sản phẩm.</p>
        {waking && <p className="scan-notice">Đang khởi động máy chủ, vui lòng đợi…</p>}

        <ScanMethodTabs />
        <BarcodeInputTabs value={input} onChange={setInput} cameraAvailable={cameraAvailable} />
        {!cameraAvailable && (
          <p className="scan-notice">Không truy cập được camera. Bạn có thể tải ảnh mã vạch hoặc nhập mã số.</p>
        )}

        {error && (
          <ScanErrorPanel
            kind={error.kind}
            barcode={error.last.barcode}
            isLoggedIn={Boolean(session)}
            onRetry={() =>
              error.kind === 'invalid' ? setError(null) : handleBarcode(error.last.barcode, error.last.method)
            }
            onManual={() => {
              setError(null)
              setInput('manual')
            }}
          />
        )}
        {submitting && <p className="scan-notice" role="status">Đang tra cứu sản phẩm…</p>}

        {input === 'camera' && cameraAvailable && (
          <CameraScanner onSubmit={handleBarcode} onUnavailable={handleCameraUnavailable} paused={submitting || Boolean(error)} />
        )}
        {input === 'upload' && <BarcodeImageUpload onSubmit={handleBarcode} disabled={submitting} />}
        {input === 'manual' && <ManualBarcodeInput onSubmit={handleBarcode} disabled={submitting} />}
      </main>
    </div>
  )
}
