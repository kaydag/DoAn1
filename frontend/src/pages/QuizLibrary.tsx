
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getQuizzes,
  getMyQuizAttempts,
  getTopics,
  type Quiz,
  type QuizAttempt,
  type QuizTopic,
} from '../services/quizService'
import '../styles/QuizLibrary.css'

type Filter = 'all' | 'not_started' | 'in_progress' | 'completed'

type QuizWithStatus = {
  quiz: Quiz
  attempt: QuizAttempt | null
  status: Exclude<Filter, 'all'>
}

const filters: { label: string; value: Filter }[] = [
  { label: 'All quizzes', value: 'all' },
  { label: 'Not started', value: 'not_started' },
  { label: 'In progress', value: 'in_progress' },
  { label: 'Completed', value: 'completed' },
]

export default function QuizLibrary() {
  const navigate = useNavigate()

  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [attempts, setAttempts] = useState<QuizAttempt[]>([])
  const [topics, setTopics] = useState<QuizTopic[]>([])

  const [activeFilter, setActiveFilter] = useState<Filter>('all')
  const [activeTopic, setActiveTopic] = useState('all')
  const [search, setSearch] = useState('')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadData() {
      try {
        setLoading(true)
        setError('')

        const [quizData, attemptData, topicData] = await Promise.all([
          getQuizzes(),
          getMyQuizAttempts(),
          getTopics(),
        ])

        if (!cancelled) {
          setQuizzes(quizData)
          setAttempts(attemptData)
          setTopics(topicData)
        }
      } catch {
        if (!cancelled) {
          setError('Unable to load quizzes. Please try again.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadData()

    return () => {
      cancelled = true
    }
  }, [])

  const quizzesWithStatus = useMemo<QuizWithStatus[]>(() => {
    return quizzes.map(quiz => {
      const quizAttempts = attempts
        .filter(attempt => attempt.quizId === quiz.id)
        .sort(
          (a, b) =>
            new Date(b.startedAt).getTime() -
            new Date(a.startedAt).getTime()
        )

      // Resume an unfinished attempt before considering older results.
      const inProgressAttempt = quizAttempts.find(
        attempt => attempt.status === 'in_progress'
      )

      if (inProgressAttempt) {
        return {
          quiz,
          attempt: inProgressAttempt,
          status: 'in_progress',
        }
      }

      const latestCompletedAttempt = quizAttempts.find(
        attempt =>
          attempt.status === 'submitted' ||
          attempt.status === 'graded'
      )

      if (latestCompletedAttempt) {
        return {
          quiz,
          attempt: latestCompletedAttempt,
          status: 'completed',
        }
      }

      return {
        quiz,
        attempt: null,
        status: 'not_started',
      }
    })
  }, [quizzes, attempts])

const filteredQuizzes = useMemo(() => {
  const keyword = search.trim().toLowerCase()

  return quizzesWithStatus.filter(item => {
    const matchesFilter =
      activeFilter === 'all' || item.status === activeFilter

    const title = item.quiz.currentVersion?.title ?? ''
    const description = item.quiz.currentVersion?.description ?? ''

    const matchesSearch =
      !keyword ||
      title.toLowerCase().includes(keyword) ||
      description.toLowerCase().includes(keyword)

    const matchesTopic =
      activeTopic === 'all'
        ? true
        : activeTopic === 'uncategorized'
          ? item.quiz.topicId === null
          : item.quiz.topicId === Number(activeTopic)

    return matchesFilter && matchesSearch && matchesTopic
  })
}, [quizzesWithStatus, activeFilter, activeTopic, search])

  function handleQuizAction(item: QuizWithStatus) {
    if (item.status === 'in_progress' && item.attempt) {
      navigate(`/quizzes/${item.quiz.id}/attempt/${item.attempt.id}`)
      return
    }

    navigate(`/quizzes/${item.quiz.id}`)
  }

  function getStatusLabel(status: QuizWithStatus['status']) {
    switch (status) {
      case 'in_progress':
        return 'In progress'
      case 'completed':
        return 'Completed'
      default:
        return 'Not started'
    }
  }

  function getActionLabel(status: QuizWithStatus['status']) {
    switch (status) {
      case 'in_progress':
        return 'Continue quiz'
      case 'completed':
        return 'Try again'
      default:
        return 'Start quiz'
    }
  }

  return (
    <main className="quiz-library">
      <section className="quiz-library-heading">
        <div>
          <span className="quiz-eyebrow">YOUR LEARNING</span>
          <h1>Quizzes</h1>
          <p>
            Test your understanding and practise what you've learned.
          </p>
        </div>

        <div className="quiz-library-count">
          <strong>{quizzes.length}</strong>
          <span>Available {quizzes.length === 1 ? 'quiz' : 'quizzes'}</span>
        </div>
      </section>

      <section className="quiz-library-toolbar">
        <div className="quiz-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            placeholder="Search quizzes..."
            value={search}
            onChange={event => setSearch(event.target.value)}
            aria-label="Search quizzes"
          />
        </div>

        <div className="quiz-topic-filter">
        <select
          value={activeTopic}
          onChange={event => setActiveTopic(event.target.value)}
          aria-label="Filter quizzes by topic"
        >
          <option value="all">All topics</option>

          {topics.map(topic => (
            <option key={topic.id} value={topic.id}>
              {topic.title}
            </option>
          ))}

          <option value="uncategorized">Uncategorized</option>
        </select>
      </div>

        <div className="quiz-filters" aria-label="Filter quizzes">
          {filters.map(filter => (
            <button
              key={filter.value}
              type="button"
              className={
                activeFilter === filter.value ? 'active' : ''
              }
              onClick={() => setActiveFilter(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </section>

      <section className="quiz-library-results">
        <div className="quiz-results-heading">
          <h2>Available quizzes</h2>
          <span>
            {filteredQuizzes.length}{' '}
            {filteredQuizzes.length === 1 ? 'quiz' : 'quizzes'}
          </span>
        </div>

        {loading && (
          <div className="quiz-library-message">
            Loading quizzes...
          </div>
        )}

        {!loading && error && (
          <div className="quiz-library-message quiz-library-error">
            {error}
          </div>
        )}

        {!loading && !error && filteredQuizzes.length === 0 && (
          <div className="quiz-library-empty">
            <span className="quiz-empty-icon">📚</span>
            <h3>No quizzes found</h3>
            <p>
              {search || activeFilter !== 'all' || activeTopic !== 'all'
              ? 'Try a different search term or filter.'
              : 'There are no quizzes in this category yet.'}
            </p>
            {(search || activeFilter !== 'all' || activeTopic !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setActiveFilter('all')
                  setActiveTopic('all')
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {!loading && !error && filteredQuizzes.length > 0 && (
          <div className="quiz-card-grid">
            {filteredQuizzes.map(item => {
              const version = item.quiz.currentVersion
              if (!version) return null

              const questionCount = version.questions.length

              return (
                <article
                  className="quiz-card"
                  key={item.quiz.id}
                >
                  <div className="quiz-card-top">
                    <span
                      className={`quiz-status quiz-status-${item.status}`}
                    >
                      {getStatusLabel(item.status)}
                    </span>

                    <span className="quiz-question-count">
                      {questionCount}{' '}
                      {questionCount === 1 ? 'question' : 'questions'}
                    </span>
                  </div>

                  <div className="quiz-card-content">
                    <h3>{version.title}</h3>

                    <p>
                      {version.description ||
                        'Review what you have learned with this quiz.'}
                    </p>

                    {item.status === 'in_progress' && item.attempt && (
                      <div className="quiz-card-progress">
                        <span>
                          Started{' '}
                          {new Date(
                            item.attempt.startedAt
                          ).toLocaleDateString()}
                        </span>
                      </div>
                    )}

                    {item.status === 'completed' && item.attempt && (
                      <div className="quiz-card-score">
                        <span>Latest result</span>
                        <strong>
                          {item.attempt.score === null
                            ? 'Awaiting review'
                            : `${item.attempt.score}%`}
                        </strong>
                      </div>
                    )}
                  </div>

                  <div className="quiz-card-actions">
                    <button
                      type="button"
                      className="quiz-primary-button"
                      onClick={() => handleQuizAction(item)}
                    >
                      {getActionLabel(item.status)}
                      <span aria-hidden="true">→</span>
                    </button>

                    {item.status === 'completed' && (
                      <button
                        type="button"
                        className="quiz-history-button"
                        onClick={() =>
                          navigate(
                            `/quizzes/${item.quiz.id}/history`
                          )
                        }
                      >
                        View history
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </main>
  )
}
