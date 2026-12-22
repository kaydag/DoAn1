import { Link } from 'react-router-dom'
import { SCAN_ERROR_MESSAGES, type ScanErrorKind } from '../../lib/greenScoreDisplay'
import ProductRequestForm from './ProductRequestForm'

type Props = {
  kind: ScanErrorKind
  barcode: string | null
  isLoggedIn: boolean
  onRetry: () => void
  onManual: () => void
}

// Hiển thị lỗi quét theo luồng thay thế của use case (A1, A2, E1, rate limit, mất kết nối)
export default function ScanErrorPanel({ kind, barcode, isLoggedIn, onRetry, onManual }: Props) {
  return (
    <section className="scan-card scan-error" role="alert">
      <p>{SCAN_ERROR_MESSAGES[kind]}</p>

      {kind === 'invalid' && (
        <div className="scan-actions">
          <button type="button" className="scan-button" onClick={onRetry}>Scan again</button>
          <button type="button" className="scan-button scan-button-secondary" onClick={onManual}>Enter number</button>
        </div>
      )}

      {(kind === 'unavailable' || kind === 'network') && (
        <div className="scan-actions">
          <button type="button" className="scan-button" onClick={onRetry}>Try again</button>
        </div>
      )}

      {kind === 'not_found' &&
        (isLoggedIn && barcode ? (
          <ProductRequestForm barcode={barcode} />
        ) : (
          <Link to="/login" className="scan-button scan-button-secondary">Sign in to request product information</Link>
        ))}
    </section>
  )
}
