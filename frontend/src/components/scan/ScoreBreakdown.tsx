import { useState } from 'react'
import type { GreenScore } from '../../services/scanService'

function Row({ label, value, source }: { label: string; value: string; source: string }) {
  const [open, setOpen] = useState(false)
  return (
    <li className="scan-breakdown-row">
      <div className="scan-breakdown-main">
        <span className="scan-breakdown-value">{value}</span>
        <span className="scan-breakdown-label">{label}</span>
        <button type="button" className="scan-link-button" aria-expanded={open} onClick={() => setOpen(!open)}>
          Source
        </button>
      </div>
      {open && <p className="scan-breakdown-source">{source.replace('Agribalyse qua Open Food Facts', 'Agribalyse via Open Food Facts')}</p>}
    </li>
  )
}

const signed = (v: number) => (v > 0 ? `+${v}` : `−${Math.abs(v)}`)

// Điểm nền và từng điều chỉnh, kèm nguồn (mở khi bấm)
export default function ScoreBreakdown({ greenScore }: { greenScore: GreenScore }) {
  return (
    <section className="scan-card">
      <h2 className="scan-section-title">Score breakdown</h2>
      <ul className="scan-breakdown">
        <Row label="Base score" value={String(greenScore.baseline.value)} source={greenScore.baseline.source} />
        {greenScore.adjustments.map((a) => (
          <Row key={a.key} label={a.reason} value={signed(a.value)} source={a.source} />
        ))}
      </ul>
      {greenScore.adjustments.length === 0 && <p className="scan-muted">No adjustments</p>}
    </section>
  )
}
