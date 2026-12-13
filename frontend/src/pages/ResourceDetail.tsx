
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import ResourceBlockRenderer from '../components/resources/ResourceBlockRenderer'

import {
  completeReading,
  getResourceImageUrl,
  getResourceReaderData,
  startReading,
  type ResourceReaderData,
} from '../services/resourceService'

import '../styles/ResourceDetail.css'

export default function ResourceDetail() {
  const { resourceId } = useParams()
  const navigate = useNavigate()

  const [resource, setResource] = useState<ResourceReaderData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    let sessionId: string | null = null
    let completionRequested = false

    async function completeSession() {
      if (!sessionId || completionRequested) return

      completionRequested = true

      try {
        await completeReading(sessionId)
      } catch (err) {
        console.error('Failed to complete reading session:', err)
      }
    }

    async function loadResource() {
      if (!resourceId) {
        setError('Resource not found.')
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError('')
        setResource(null)

        // Always create a new session for this visit.
        const session = await startReading(resourceId)

        sessionId = session.sessionId

        // The page may have been left while the session was starting.
        if (cancelled) {
          await completeSession()
          return
        }

        // Load the exact version assigned to this session.
        const data = await getResourceReaderData(session.versionId)

        if (cancelled) {
          await completeSession()
          return
        }

        setResource(data)
      } catch (err) {
        console.error('Failed to load resource:', err)

        if (!cancelled) {
          setError(
            'Unable to load this resource. It may no longer be available.'
          )
        }

        // Don't leave a session unfinished if loading failed.
        await completeSession()
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadResource()

    return () => {
      cancelled = true
      void completeSession()
    }
  }, [resourceId])

  function formatDate(date: string | null) {
    if (!date) return ''

    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) return ''

    return parsedDate.toLocaleDateString('en', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  }

  function isSafeExternalUrl(value: string): boolean {
    try {
      const url = new URL(value)

      return url.protocol === 'https:' || url.protocol === 'http:'
    } catch {
      return false
    }
  }

  if (loading) {
    return (
      <main className="resource-detail-page">
        <div className="resource-detail-status">
          <p>Preparing your reading experience...</p>
        </div>
      </main>
    )
  }

  if (error || !resource) {
    return (
      <main className="resource-detail-page">
        <div className="resource-detail-status">
          <p role="alert">
            {error || 'Resource not found.'}
          </p>

          <button
            type="button"
            onClick={() => navigate('/resources-news')}
          >
            Back to resources
          </button>
        </div>
      </main>
    )
  }

  const thumbnailUrl = getResourceImageUrl(resource.thumbnailPath)

  return (
    <main className="resource-detail-page">
      <div className="resource-detail-container">
        <button
          type="button"
          className="resource-back-button"
          onClick={() => navigate('/resources-news')}
        >
          <span aria-hidden="true">←</span>
          Back to resources
        </button>

        <article className="resource-reader">
          <header className="resource-reader-header">
            <div className="resource-reader-meta">
              <span className="resource-reader-type">
                {resource.type}
              </span>

              <span>Version {resource.versionNumber}</span>

              {resource.publishedAt && (
                <span>
                  Published {formatDate(resource.publishedAt)}
                </span>
              )}
            </div>

            <h1>{resource.title}</h1>

            {resource.description && (
              <p className="resource-reader-description">
                {resource.description}
              </p>
            )}
          </header>

          {thumbnailUrl && (
            <div className="resource-reader-thumbnail">
              <img
                src={thumbnailUrl}
                alt=""
              />
            </div>
          )}

          <div className="resource-reader-content">
            <ResourceBlockRenderer blocks={resource.blocks} />
          </div>

          {resource.references.length > 0 && (
            <section className="resource-reader-references">
              <h2>References and further reading</h2>

              <ul>
                {resource.references.map(reference => (
                  <li key={reference.id}>
                    <div>
                      <span className="resource-reference-kind">
                        {reference.kind.replaceAll('_', ' ')}
                      </span>

                      {reference.url &&
                      isSafeExternalUrl(reference.url) ? (
                        <a
                          href={reference.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {reference.label} ↗
                        </a>
                      ) : (
                        <span>{reference.label}</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>

        <div className="resource-reader-footer">
          <button
            type="button"
            onClick={() => navigate('/resources-news')}
          >
            ← Back to resource library
          </button>
        </div>
      </div>
    </main>
  )
}
