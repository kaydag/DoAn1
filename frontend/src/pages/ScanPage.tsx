import { type ReactNode, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import BarcodeImageUpload from '../components/scan/BarcodeImageUpload'
import CameraScanner from '../components/scan/CameraScanner'
import ManualBarcodeInput from '../components/scan/ManualBarcodeInput'
import PublicHeader from '../components/scan/PublicHeader'
import ScanErrorPanel from '../components/scan/ScanErrorPanel'
import { BarcodeInputTabs, ScanMethodTabs, type BarcodeInput } from '../components/scan/ScanMethodTabs'
import { useAuth } from '../contexts/AuthContext'
import { gradeColor, scanErrorKind, type ScanErrorKind } from '../lib/greenScoreDisplay'
import { ApiError } from '../services/api'
import { scanBarcode, wakeBackend, type ScanMethod } from '../services/scanService'
import '../styles/Scan.css'

const WAKE_NOTICE_DELAY_MS = 3000

type LastScan = { barcode: string; method: ScanMethod }

type ScanPageProps = {
  children?: ReactNode
  embedded?: boolean
}

export default function ScanPage({ children, embedded = false }: ScanPageProps) {

  const resultPanel = useRef<HTMLElement>(null)
  const hasResult = Boolean(children)
  const navigate = useNavigate()
  const { session } = useAuth()
  const [input, setInput] = useState<BarcodeInput>(hasResult ? 'manual' : 'camera')
  const [cameraAvailable, setCameraAvailable] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<{ kind: ScanErrorKind; last: LastScan } | null>(null)
  const [waking, setWaking] = useState(false)
  // Chặn gửi trùng ngay lập tức (state chưa kịp cập nhật khi camera đọc liên tiếp)
  const inFlight = useRef(false)

  // Đánh thức backend trên Render; chỉ báo khi chậm hơn 3 giây
  useEffect(() => {
    if (hasResult) {
      const panel = resultPanel.current
      panel?.focus({ preventScroll: true })
      if (window.matchMedia?.('(max-width: 859px)').matches) panel?.scrollIntoView?.({ block: 'start' })
      return
    }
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
  }, [hasResult])

  async function handleBarcode(barcode: string, method: ScanMethod) {
    if (inFlight.current) return
    inFlight.current = true
    setSubmitting(true)
    setError(null)
    try {
      const result = await scanBarcode(barcode, method)
      navigate(`/scan/products/${result.product.id}`, {
        state: { result },
      })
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
    <div className="scan-page" lang="en">
      {!embedded && <PublicHeader />}
      <main className="scan-main">
        <div className="scan-heading">
          <span>SHOP GREENER</span>
          <h1 className="scan-title">Product scanner</h1>
          <p>Scan a barcode to see product details and the Green Score.</p>
        </div>
        <div className="scan-workspace">
          <section className="scan-controls" aria-label="Scan a product">
            {waking && <p className="scan-notice">Starting the server, please wait…</p>}

            <ScanMethodTabs />
            <BarcodeInputTabs value={input} onChange={setInput} cameraAvailable={cameraAvailable} />
            {!cameraAvailable && (
              <p className="scan-notice">Camera unavailable. Upload a barcode image or enter the number instead.</p>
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
            {submitting && <p className="scan-notice" role="status">Looking up product…</p>}

            {input === 'camera' && cameraAvailable && (
              <CameraScanner onSubmit={handleBarcode} onUnavailable={handleCameraUnavailable} paused={submitting} />
            )}
            {input === 'upload' && <BarcodeImageUpload onSubmit={handleBarcode} disabled={submitting} />}
            {input === 'manual' && <ManualBarcodeInput onSubmit={handleBarcode} disabled={submitting} />}
          </section>
          <section ref={resultPanel} tabIndex={-1} aria-label="Scan results" className="scan-results">
            {children ?? (
              <div className="scan-placeholder">
                <svg viewBox="0 0 64 64" width="58" aria-hidden="true" fill="none" stroke="currentColor">
                  <path strokeWidth="3" strokeLinecap="round" d="M6 19V8H17M47 8H58V19M6 45V56H17M47 56H58V45" />
                  <path strokeWidth="4" d="M16 18V46M24 18V46M29 18V46M40 18V46M48 18V46" />
                  <path strokeWidth="2" d="M34 18V46M44 18V46" />
                  <path stroke="#81b453" strokeWidth="3" d="M3 32H61" />
                </svg>
                <h2>Scan results</h2>
                <p className="scan-muted">Your product will appear here. When a score is available, you’ll also see how it was calculated.</p>
                <div className="scan-scale" aria-label="Green Score grades from highest to lowest">
                  {(['A+', 'A', 'B', 'C', 'D', 'E', 'F'] as const).map(grade => (
                    <span key={grade} style={{ borderColor: gradeColor(grade) }}>{grade}</span>
                  ))}
                </div>
                <small>A+ is the highest Green Score grade.</small>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}
