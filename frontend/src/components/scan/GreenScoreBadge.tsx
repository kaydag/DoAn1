import { clampScore, confidenceLabel, gradeColor } from '../../lib/greenScoreDisplay'
import type { GreenScore } from '../../services/scanService'

const RADIUS = 52
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

// Vòng điểm (vẽ theo điểm đã kẹp 0–100, số hiển thị là điểm gốc) + hạng + độ tin cậy
export default function GreenScoreBadge({ greenScore }: { greenScore: GreenScore }) {
  const percent = clampScore(greenScore.score)
  const color = gradeColor(greenScore.grade)
  return (
    <div className="scan-score">
      <svg
        viewBox="0 0 120 120"
        className="scan-score-ring"
        data-testid="score-ring"
        data-percent={percent}
        role="img"
        aria-label={`Green Score ${Math.round(greenScore.score)}, grade ${greenScore.grade}`}
      >
        <circle cx="60" cy="60" r={RADIUS} className="scan-score-track" />
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          stroke={color}
          className="scan-score-value"
          strokeDasharray={`${(percent / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
          transform="rotate(-90 60 60)"
        />
        <text x="60" y="70" textAnchor="middle" className="scan-score-number" data-testid="score">
          {Math.round(greenScore.score)}
        </text>
      </svg>
      <div className="scan-score-meta">
        <span className="scan-grade" data-testid="grade" style={{ backgroundColor: color }}>
          {greenScore.grade}
        </span>
        <span className="scan-confidence">Confidence: {confidenceLabel(greenScore.confidence)}</span>
      </div>
    </div>
  )
}
