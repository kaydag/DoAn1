import { type ReactNode, useEffect, useRef, useState } from 'react'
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
  state: { result, embedded },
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
      <main className="scan-main scan-workspace">
        <section className="scan-controls">
          <h1 className="scan-title">Product scanner</h1>
          <p className="scan-muted">Scan a barcode to see product details and the Green Score.</p>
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
              <svg viewBox="0 0 120 88" width="120" aria-hidden="true" fill="none" stroke="currentColor">
                <path strokeWidth="3" strokeLinecap="round" d="M8 26V10H24M96 10H112V26M8 62V78H24M96 78H112V62" />
                <path strokeWidth="4" d="M24 24V64M36 24V64M42 24V64M56 24V64M69 24V64M80 24V64M86 24V64M96 24V64" />
                <path strokeWidth="2" d="M30 24V64M50 24V64M62 24V64M74 24V64" />
                <path stroke="#88bc56" strokeWidth="3" d="M2 44H118" />
              </svg>
              <h2>Scan results</h2>
              <p className="scan-muted">Scan or enter a barcode to see product details and the Green Score here.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
