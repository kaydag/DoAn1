
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import {
  getQuizAnswers,
  getQuizAttempt,
  getQuizQuestionFeedback,
  getQuizVersionForAttempt,
} from '../services/quizService'

import type {
  QuizAnswer,
  QuizAttempt,
  QuizQuestionFeedback,
  QuizVersion,
} from '../services/quizService'

import '../styles/QuizResult.css'

export default function QuizResult() {
  const { quizId, attemptId } = useParams()
  const navigate = useNavigate()

  const [attempt, setAttempt] = useState<QuizAttempt | null>(null)
  const [quiz, setQuiz] = useState<QuizVersion | null>(null)
  const [answers, setAnswers] = useState<QuizAnswer[]>([])
  const [feedback, setFeedback] = useState<QuizQuestionFeedback[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadResult() {
      try {
        const parsedQuizId = Number(quizId)
        const parsedAttemptId = Number(attemptId)

        if (
          !Number.isInteger(parsedQuizId) ||
          !Number.isInteger(parsedAttemptId)
        ) {
          throw new Error('Invalid quiz or attempt ID.')
        }

        const [
          attemptData,
          versionData,
          answerData,
          feedbackData,
        ] = await Promise.all([
          getQuizAttempt(parsedAttemptId),
          getQuizVersionForAttempt(parsedAttemptId),
          getQuizAnswers(parsedAttemptId),
          getQuizQuestionFeedback(parsedAttemptId),
        ])

        if (cancelled) return

        if (
          !attemptData ||
          attemptData.quizId !== parsedQuizId ||
          attemptData.status === 'in_progress'
        ) {
          throw new Error('This quiz result could not be found.')
        }

        if (!versionData) {
          throw new Error('Quiz information could not be loaded.')
        }

        setAttempt(attemptData)
        setQuiz(versionData)
        setAnswers(answerData)
        setFeedback(feedbackData)
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load quiz results.'
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadResult()

    return () => {
      cancelled = true
    }
  }, [quizId, attemptId])

  if (loading) {
    return (
      <main className="quiz-result-page">
        <p className="quiz-result-loading">Loading your results...</p>
      </main>
    )
  }

  if (error || !attempt || !quiz) {
    return (
      <main className="quiz-result-page">
        <section className="quiz-result-error">
          <h2>Unable to load results</h2>
          <p>{error || 'Something went wrong.'}</p>
          <button
            onClick={() => navigate('/quizzes')}
            className="quiz-result-primary-button"
          >
            Back to quizzes
          </button>
        </section>
      </main>
    )
  }

  const pendingReview = attempt.status === 'submitted'
  const orderedQuestions = [...quiz.questions].sort(
    (a, b) => a.displayOrder - b.displayOrder
  )

  const correctCount = answers.filter(
    answer =>
      answer.pointsAwarded !== null &&
      answer.pointsAwarded === answer.maxPointsSnapshot
  ).length

  const totalObjectiveQuestions = quiz.questions.filter(
    question => question.questionType !== 'short_answer'
  ).length

  const formattedDate = attempt.submittedAt
    ? new Date(attempt.submittedAt).toLocaleString()
    : 'Not available'

  return (
    <main className="quiz-result-page">
      <div className="quiz-result-content">
        <Link to="/quizzes" className="quiz-result-back">
          ← Back to quizzes
        </Link>

        <section className="quiz-result-summary">
          <span className="quiz-result-eyebrow">QUIZ RESULTS</span>

          <h1>{attempt.quizTitleSnapshot}</h1>

          {pendingReview ? (
            <>
              <div className="quiz-result-pending">
                <span className="quiz-result-status-icon">⌛</span>
                <h2>Awaiting manual review</h2>
                <p>
                  Your written answers have been submitted and are waiting
                  for a reviewer. Your final score and pass status will be
                  available after grading.
                </p>
              </div>

              <div className="quiz-result-provisional">
                <span>Automatically graded questions</span>
                <strong>
                  {correctCount} / {totalObjectiveQuestions} correct
                </strong>
              </div>
            </>
          ) : (
            <>
              <div
                className={`quiz-result-status ${
                  attempt.passed ? 'passed' : 'failed'
                }`}
              >
                {attempt.passed ? 'Quiz passed' : 'Not passed yet'}
              </div>

              <div className="quiz-result-score">
                <strong>
                  {attempt.score !== null
                    ? `${Number(attempt.score.toFixed(1))}%`
                    : '—'}
                </strong>
                <span>Final score</span>
              </div>

              <p className="quiz-result-passing">
                Passing score: {attempt.passingScoreSnapshot}%
              </p>
            </>
          )}

          <div className="quiz-result-meta">
            <span>Submitted: {formattedDate}</span>
            <span>Version {quiz.versionNumber}</span>
          </div>
        </section>

        <div className="quiz-result-section-heading">
          <div>
            <h2>Review your answers</h2>
            <p>Review each question and its learning explanation.</p>
          </div>
        </div>

        <div className="quiz-result-questions">
          {orderedQuestions.map((question, index) => {
            const answer = answers.find(
              item => item.questionId === question.id
            )

            const questionFeedback = feedback.find(
              item => item.questionId === question.id
            )

            const isShortAnswer =
              question.questionType === 'short_answer'

            const isCorrect =
                answer !== undefined &&
                answer.pointsAwarded !== null &&
                answer.pointsAwarded === answer.maxPointsSnapshot

            const selectedOption = question.options.find(
              option => option.id === answer?.selectedOptionId
            )

            return (
              <section
                className="quiz-result-question"
                key={question.id}
              >
                <div className="quiz-result-question-top">
                  <span>Question {index + 1}</span>

                  {isShortAnswer ? (
                    <span className="quiz-answer-pending">
                      Awaiting review
                    </span>
                  ) : (
                    <span
                      className={
                        isCorrect
                          ? 'quiz-answer-correct'
                          : 'quiz-answer-incorrect'
                      }
                    >
                      {isCorrect ? 'Correct' : 'Incorrect'}
                    </span>
                  )}
                </div>

                <h3>{question.questionText}</h3>

                {isShortAnswer ? (
                  <div className="quiz-result-written-answer">
                    <span>Your answer</span>
                    <p>
                      {answer?.answerText || 'No answer submitted.'}
                    </p>
                  </div>
                ) : (
                  <div className="quiz-result-answer">
                    <span>Your answer</span>
                    <p>
                      {selectedOption?.optionText ||
                        'No answer submitted.'}
                    </p>
                  </div>
                )}

                {isShortAnswer ? (
                  <div className="quiz-result-explanation pending">
                    <strong>Manual review required</strong>
                    <p>
                      A reviewer will assess your written response and
                      assign points and feedback.
                    </p>
                  </div>
                ) : (
                  <div
                    className={`quiz-result-explanation ${
                      isCorrect ? 'correct' : 'incorrect'
                    }`}
                  >
                    <strong>
                      {isCorrect ? 'Well done!' : 'Keep learning'}
                    </strong>
                    <p>
                      {questionFeedback?.explanation ||
                        'No explanation is available for this question.'}
                    </p>
                  </div>
                )}
              </section>
            )
          })}
        </div>

        <div className="quiz-result-actions">
          <Link
            to={`/quizzes/${quiz.quizId}/history`}
            className="quiz-result-secondary-button"
          >
            View attempt history
          </Link>

          <Link
            to={`/quizzes/${quiz.quizId}`}
            className="quiz-result-primary-button"
          >
            Try again
          </Link>
        </div>
      </div>
    </main>
  )
}
