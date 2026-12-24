
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import {
  getQuizAttempt,
  getQuizAnswers,
  getQuizVersionForAttempt,
  saveQuizAnswer,
  startQuizAttempt,
  submitQuizAttempt,
} from '../services/quizService'

import type { QuizVersion } from '../services/quizService'

import '../styles/QuizAttempt.css'

type AnswerValue = {
  selectedOptionId: number | null
  answerText: string
}

export default function QuizAttempt() {
  const { quizId, attemptId } = useParams()
  const navigate = useNavigate()

  const [quiz, setQuiz] = useState<QuizVersion | null>(null)
  const [answers, setAnswers] = useState<Record<number, AnswerValue>>({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [saveStatus, setSaveStatus] = useState('All changes saved')
  const [error, setError] = useState('')

  const pendingSaves = useRef<Map<number, Promise<void>>>(new Map())

  useEffect(() => {
    let cancelled = false

    async function loadQuiz() {
      try {
        setLoading(true)
        setError('')

        const parsedQuizId = Number(quizId)

        if (!Number.isInteger(parsedQuizId) || parsedQuizId <= 0) {
          throw new Error('Invalid quiz ID.')
        }

        let activeAttemptId: number

        if (attemptId) {
          activeAttemptId = Number(attemptId)

          if (!Number.isInteger(activeAttemptId) || activeAttemptId <= 0) {
            throw new Error('Invalid attempt ID.')
          }
        } else {
          const newAttempt = await startQuizAttempt(parsedQuizId)

          if (cancelled) return

          navigate(
            `/quizzes/${parsedQuizId}/attempt/${newAttempt.id}`,
            { replace: true }
          )
          return
        }

        const [attempt, version, savedAnswers] = await Promise.all([
          getQuizAttempt(activeAttemptId),
          getQuizVersionForAttempt(activeAttemptId),
          getQuizAnswers(activeAttemptId),
        ])

        if (cancelled) return

        if (!attempt || attempt.quizId !== parsedQuizId) {
          throw new Error('This quiz attempt could not be found.')
        }

        if (attempt.status !== 'in_progress') {
          navigate(
            `/quizzes/${parsedQuizId}/result/${activeAttemptId}`,
            { replace: true }
          )
          return
        }

        if (!version) {
          throw new Error('The quiz version could not be loaded.')
        }

        setQuiz(version)

        const restoredAnswers: Record<number, AnswerValue> = {}

        savedAnswers.forEach(answer => {
          restoredAnswers[answer.questionId] = {
            selectedOptionId: answer.selectedOptionId,
            answerText: answer.answerText ?? '',
          }
        })

        setAnswers(restoredAnswers)
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load this quiz.'
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadQuiz()

    return () => {
      cancelled = true
    }
  }, [quizId, attemptId, navigate])

  async function saveAnswer(
    questionId: number,
    value: AnswerValue
  ) {
    const question = quiz?.questions.find(
      item => item.id === questionId
    )

    if (!question || !attemptId) return

    setSaveStatus('Saving...')

    const savePromise = saveQuizAnswer(
      Number(attemptId),
      questionId,
      value.selectedOptionId,
      question.questionType === 'short_answer'
        ? value.answerText
        : null
    ).then(() => {
      setSaveStatus('All changes saved')
    }).catch(err => {
      setSaveStatus('Unable to save changes')
      throw err
    })

    pendingSaves.current.set(questionId, savePromise)

    try {
      await savePromise
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save your answer.'
      )
    } finally {
      if (pendingSaves.current.get(questionId) === savePromise) {
        pendingSaves.current.delete(questionId)
      }
    }
  }

  function handleOptionChange(
    questionId: number,
    optionId: number
  ) {
    const value: AnswerValue = {
      selectedOptionId: optionId,
      answerText: '',
    }

    setAnswers(previous => ({
      ...previous,
      [questionId]: value,
    }))

    void saveAnswer(questionId, value)
  }

  function handleTextChange(
    questionId: number,
    answerText: string
  ) {
    setAnswers(previous => ({
      ...previous,
      [questionId]: {
        selectedOptionId: null,
        answerText,
      },
    }))
  }

  async function handleSubmit() {
    if (!quiz || !attemptId) return

    const unanswered = quiz.questions.filter(question => {
      if (!question.isRequired) return false

      const answer = answers[question.id]

      return question.questionType === 'short_answer'
        ? !answer?.answerText.trim()
        : answer?.selectedOptionId === null ||
            answer?.selectedOptionId === undefined
    })

    if (unanswered.length > 0) {
      setError(
        `You still have ${unanswered.length} required question(s) unanswered.`
      )

      document
        .getElementById(`question-${unanswered[0].id}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })

      return
    }

    const confirmed = window.confirm(
      'Are you sure you want to submit this quiz? You cannot change your answers after submission.'
    )

    if (!confirmed) return

    try {
      setSubmitting(true)
      setError('')
      setSaveStatus('Saving final answers...')

      // Save the latest answer for every question before submission.
      await Promise.all(
        quiz.questions.map(question => {
          const value = answers[question.id] ?? {
            selectedOptionId: null,
            answerText: '',
          }

          return saveQuizAnswer(
            Number(attemptId),
            question.id,
            value.selectedOptionId,
            question.questionType === 'short_answer'
              ? value.answerText
              : null
          )
        })
      )

      // Wait for any earlier automatic saves to finish as well.
      await Promise.all(pendingSaves.current.values())

      await submitQuizAttempt(Number(attemptId))

      navigate(
        `/quizzes/${quiz.quizId}/result/${attemptId}`,
        { replace: true }
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit this quiz.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <main className="quiz-attempt-page">
        <div className="quiz-loading">Loading quiz...</div>
      </main>
    )
  }

  if (error && !quiz) {
    return (
      <main className="quiz-attempt-page">
        <div className="quiz-error-panel">
          <h2>Unable to open quiz</h2>
          <p>{error}</p>
          <button
            className="quiz-secondary-button"
            onClick={() => navigate('/quizzes')}
          >
            Back to quizzes
          </button>
        </div>
      </main>
    )
  }

  if (!quiz) return null

  const orderedQuestions = [...quiz.questions].sort(
    (a, b) => a.displayOrder - b.displayOrder
  )

  const answeredCount = orderedQuestions.filter(question => {
    const answer = answers[question.id]

    return question.questionType === 'short_answer'
      ? Boolean(answer?.answerText.trim())
      : answer?.selectedOptionId !== null &&
          answer?.selectedOptionId !== undefined
  }).length

  return (
    <main className="quiz-attempt-page">
      <div className="quiz-attempt-content">
        <button
          className="quiz-back-button"
          onClick={() => navigate('/quizzes')}
          type="button"
        >
          ← Back to quizzes
        </button>

        <section className="quiz-intro-card">
          <div className="quiz-intro-top">
            <span className="quiz-category-label">KNOWLEDGE CHECK</span>
            <span className="quiz-version-label">
              Version {quiz.versionNumber}
            </span>
          </div>

          <h1>{quiz.title}</h1>

          {quiz.description && (
            <p className="quiz-description">{quiz.description}</p>
          )}

          <div className="quiz-instructions">
            <h3>Instructions</h3>
            <ul>
              <li>Read each question carefully before answering.</li>
              <li>You can change your answers before submitting.</li>
              <li>Your answers are saved as you work.</li>
              <li>Written answers may require manual review.</li>
            </ul>
          </div>

          <div className="quiz-progress">
            <div className="quiz-progress-info">
              <span>
                {answeredCount} of {orderedQuestions.length} questions answered
              </span>
              <span>
                {orderedQuestions.length > 0
                  ? Math.round(
                      (answeredCount / orderedQuestions.length) * 100
                    )
                  : 0}%
              </span>
            </div>

            <div className="quiz-progress-track">
              <div
                className="quiz-progress-fill"
                style={{
                  width: `${
                    orderedQuestions.length > 0
                      ? (answeredCount / orderedQuestions.length) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        </section>

        <div className="quiz-question-list">
          {orderedQuestions.map((question, index) => {
            const answer = answers[question.id]

            return (
              <section
                className="quiz-question-card"
                id={`question-${question.id}`}
                key={question.id}
              >
                <div className="quiz-question-heading">
                  <span className="quiz-question-number">
                    Question {index + 1}
                  </span>

                  <span className="quiz-question-points">
                    {question.points}{' '}
                    {question.points === 1 ? 'point' : 'points'}
                  </span>
                </div>

                <h2>
                  {question.questionText}
                  {question.isRequired && (
                    <span className="quiz-required"> *</span>
                  )}
                </h2>

                {question.images.length > 0 && (
                  <div className="quiz-question-images">
                    {question.images.map(image => (
                      <img
                        key={image.id}
                        src={image.imageUrl}
                        alt={image.altText || 'Question image'}
                        className="quiz-question-image"
                      />
                    ))}
                  </div>
                )}

                {question.questionType === 'short_answer' ? (
                  <div className="quiz-short-answer">
                    <label htmlFor={`answer-${question.id}`}>
                      Your answer
                    </label>
                    <textarea
                      id={`answer-${question.id}`}
                      value={answer?.answerText ?? ''}
                      onChange={event =>
                        handleTextChange(question.id, event.target.value)
                      }
                      onBlur={() =>
                        saveAnswer(
                          question.id,
                          answer ?? {
                            selectedOptionId: null,
                            answerText: '',
                          }
                        )
                      }
                      placeholder="Write your answer here..."
                      rows={5}
                    />
                    <span className="quiz-field-hint">
                      Your written response will be reviewed separately.
                    </span>
                  </div>
                ) : (
                  <div className="quiz-options">
                    {question.options
                      .slice()
                      .sort((a, b) => a.displayOrder - b.displayOrder)
                      .map(option => (
                        <label
                          className={`quiz-option ${
                            answer?.selectedOptionId === option.id
                              ? 'selected'
                              : ''
                          }`}
                          key={option.id}
                        >
                          <input
                            type="radio"
                            name={`question-${question.id}`}
                            value={option.id}
                            checked={
                              answer?.selectedOptionId === option.id
                            }
                            onChange={() =>
                              handleOptionChange(question.id, option.id)
                            }
                          />
                          <span className="quiz-option-indicator" />
                          <span className="quiz-option-text">
                            {option.optionText}
                          </span>
                        </label>
                      ))}
                  </div>
                )}
              </section>
            )
          })}
        </div>

        {error && (
          <div className="quiz-inline-error" role="alert">
            {error}
          </div>
        )}

        <section className="quiz-submit-section">
          <div className="quiz-save-status">
            <span className="quiz-save-dot" />
            {saveStatus}
          </div>

          <div className="quiz-submit-bottom">
            <p>
              Review your answers before submitting. You won't be able to edit
              them afterwards.
            </p>

            <button
              className="quiz-submit-button"
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit quiz'}
            </button>
          </div>
        </section>
      </div>
    </main>
  )
}
