import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import GreenScoreBadge from '../components/scan/GreenScoreBadge'
import ScanPage from './ScanPage'
import ScoreBreakdown from '../components/scan/ScoreBreakdown'
import { useAuth } from '../contexts/AuthContext'
import { ApiError } from '../services/api'
import { getProduct, type ProductView, type ScanResult } from '../services/scanService'
import '../styles/Scan.css'

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; notFound: boolean }
  | { status: 'ready'; view: ProductView }

// Kết quả quét. Sau khi quét: dữ liệu nằm trong location.state; mở trực tiếp: tải bằng GET
export default function ScanResultPage({
  embedded = false,
}: {
  embedded?: boolean
}) {
  const { key } = useLocation()

  return (
    <ScanPage key={key} embedded={embedded}>
      <ResultContent embedded={embedded} />
    </ScanPage>
  )
}

function ResultContent({ embedded }: { embedded: boolean }) {
  const { id } = useParams()
  const location = useLocation()
  const fromScan = (location.state as { result?: ScanResult } | null)?.result
  const { session } = useAuth()
  const [state, setState] = useState<LoadState>(
    fromScan ? { status: 'ready', view: fromScan } : { status: 'loading' },
  )

  const load = useCallback(async () => {
    try {
      setState({ status: 'ready', view: await getProduct(id!) })
    } catch (err) {
      setState({ status: 'error', notFound: err instanceof ApiError && err.status === 404 })
    }
  }, [id])

  useEffect(() => {
    if (fromScan) return
    let ignore = false
    getProduct(id!)
      .then((view) => !ignore && setState({ status: 'ready', view }))
      .catch((err) => !ignore && setState({ status: 'error', notFound: err instanceof ApiError && err.status === 404 }))
    return () => {
      ignore = true
    }
  }, [fromScan, id])

  return (
    <>
      {state.status === 'loading' && <p className="scan-muted">Loading results…</p>}

      {state.status === 'error' && (
        <section className="scan-card scan-error">
          <p>{state.notFound ? 'Product not found' : 'Could not load results. Please try again.'}</p>
          {!state.notFound && (
            <button type="button" className="scan-button" onClick={() => { setState({ status: 'loading' }); load() }}>
              Try again
            </button>
          )}
          <Link to="/scan"  state={{ embedded }}  className="scan-button scan-button-secondary">Scan another product</Link>
        </section>
      )}

      {state.status === 'ready' && (
        <>
          <ProductSummary view={state.view} />
          {state.view.greenScore ? (
            <>
              <section className="scan-card">
                <GreenScoreBadge greenScore={state.view.greenScore} />
              </section>
              <ScoreBreakdown greenScore={state.view.greenScore} />
            </>
          ) : (
            <section className="scan-card">
              <p className="scan-strong">Not enough data to calculate a score</p>
              {state.view.insufficientDataReason && (
                <p className="scan-muted">{state.view.insufficientDataReason}</p>
              )}
            </section>
          )}

          {fromScan && <SavedNotice saved={fromScan.saved} loggedIn={Boolean(session)} />}

          <Link to="/scan" state={{ embedded }} className="scan-button">Scan another product</Link>
        </>
      )}
    </>
  )
}

// Chỉ hiện ngay sau khi quét (state có trường saved)
function SavedNotice({ saved, loggedIn }: { saved: boolean; loggedIn: boolean }) {
  if (saved) return <p className="scan-saved">✓ Saved to scan history</p>
  if (loggedIn) return null
  return <Link to="/login" className="scan-saved">Sign in to save your scan history</Link>
}

function ProductSummary({ view }: { view: ProductView }) {
  const p = view.product
  return (
    <section className="scan-card scan-product">
      {p.imageUrl && <img src={p.imageUrl} alt="" className="scan-product-image" />}
      <div>
        <h1 className="scan-product-name">{p.productName}</h1>
        <p className="scan-muted">{[p.brand, p.size].filter(Boolean).join(' · ')}</p>
        {!p.verified && <span className="scan-tag">Unverified data</span>}
      </div>
    </section>
  )
}
