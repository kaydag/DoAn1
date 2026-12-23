
import { useEffect, useState } from 'react'
import {
  getLeaderboard,
  type LeaderboardEntry,
  type LeaderboardPeriod,
} from '../services/leaderboardService'
import '../styles/Leaderboard.css'

export default function Leaderboard() {
  const [period, setPeriod] = useState<LeaderboardPeriod>('weekly')
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function loadLeaderboard() {
      setLoading(true)
      setError('')

      try {
        const data = await getLeaderboard(period)

        if (!cancelled) {
          setEntries(data)
        }
      } catch (err) {
        console.error('Failed to load leaderboard:', err)

        if (!cancelled) {
          setError('Unable to load the leaderboard. Please try again.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadLeaderboard()

    return () => {
      cancelled = true
    }
  }, [period, reloadKey])

  const topTen = entries.filter((entry) => entry.rank <= 10)
  const currentUser = entries.find((entry) => entry.is_current_user)

  function formatPoints(points: number) {
    return `${points.toLocaleString()} pts`
  }

  function renderEntry(entry: LeaderboardEntry, personal = false) {
    return (
      <div
        key={`${personal ? 'personal' : 'rank'}-${entry.user_id}`}
        className={`leaderboard-row${entry.is_current_user ? ' is-current-user' : ''}`}
      >
        <span className="leaderboard-rank">#{entry.rank}</span>

        <div className="leaderboard-player">
          <div className="leaderboard-avatar">
            {entry.display_name.charAt(0).toUpperCase()}
          </div>

          <span>{entry.display_name}</span>

          {entry.is_current_user && (
            <span className="leaderboard-you">You</span>
          )}
        </div>

        <strong className="leaderboard-points">
          {formatPoints(entry.points)}
        </strong>
      </div>
    )
  }

  return (
    <div className="leaderboard-page">
      <section className="leaderboard-header">
        <div>
          <span className="leaderboard-eyebrow">GREEN HABIT COMMUNITY</span>
          <h1>Leaderboard</h1>
          <p>
            Every green choice counts. See how your progress compares
            with other learners.
          </p>
        </div>

        <div className="leaderboard-header-icon">🏆</div>
      </section>

      <div className="leaderboard-period-switch">
        <button
          type="button"
          className={period === 'weekly' ? 'active' : ''}
          onClick={() => setPeriod('weekly')}
        >
          This week
        </button>

        <button
          type="button"
          className={period === 'all_time' ? 'active' : ''}
          onClick={() => setPeriod('all_time')}
        >
          All time
        </button>
      </div>

      <section className="leaderboard-section">
        <div className="leaderboard-section-heading">
          <div>
            <h2>Top 10 learners</h2>
            <p>Keep making progress and climb the rankings.</p>
          </div>

          <span className="leaderboard-section-icon">✦</span>
        </div>

        {loading ? (
          <div className="leaderboard-state">Loading rankings...</div>
        ) : error ? (
          <div className="leaderboard-state leaderboard-error">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Retry
            </button>
          </div>
        ) : topTen.length === 0 ? (
          <div className="leaderboard-state">
            <span>🌱</span>
            <strong>No rankings yet</strong>
            <p>
              Complete lessons and green actions to earn your first points!
            </p>
          </div>
        ) : (
          <div className="leaderboard-list">
            {topTen.map((entry) => renderEntry(entry))}
          </div>
        )}
      </section>

      <section className="leaderboard-section leaderboard-personal-section">
        <div className="leaderboard-section-heading">
          <div>
            <h2>Your ranking</h2>
            <p>Your personal position, always easy to find.</p>
          </div>

          <span className="leaderboard-section-icon">♙</span>
        </div>

        {loading ? (
          <div className="leaderboard-state">Loading your ranking...</div>
        ) : error ? (
          <div className="leaderboard-state">
            Your ranking is currently unavailable.
          </div>
        ) : currentUser ? (
          <div className="leaderboard-list">
            {renderEntry(currentUser, true)}
          </div>
        ) : (
          <div className="leaderboard-state">
            <span>🌿</span>
            <strong>You're not ranked yet</strong>
            <p>
              Earn points through lessons and green actions to join the
              leaderboard.
            </p>
          </div>
        )}
      </section>
    </div>
  )
}
