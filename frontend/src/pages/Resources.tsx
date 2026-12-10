
import { useEffect, useMemo, useState } from 'react'
import {
  getResources,
  type Resource,
  type ResourceCategory,
  type ResourceType,
} from '../services/resourceService'
import '../styles/Resources.css'

const categories = [
  'All',
  'Recycling',
  'Energy',
  'Food',
  'Transportation',
] as const

const resourceTypes: ('All' | ResourceType)[] = [
  'All',
  'Article',
  'Guide',
  'Update',
]

type CategoryFilter = typeof categories[number]
type TypeFilter = 'All' | ResourceType
export default function Resources() {
  const [resources, setResources] = useState<Resource[]>([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('All')
  const [type, setType] = useState<TypeFilter>('All')
  const [selectedResource, setSelectedResource] =
    useState<Resource | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadResources() {
      try {
        setLoading(true)
        setError('')

        const data = await getResources()

        if (isMounted) {
          setResources(data.resources)
        }
      } catch (err) {
        console.error('Failed to load resources:', err)

        if (isMounted) {
          setError('Unable to load resources. Please try again.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    void loadResources()

    return () => {
      isMounted = false
    }
  }, [])

  const filteredResources = useMemo(() => {
    const query = search.trim().toLowerCase()

    return resources.filter(resource => {
      const matchesSearch =
        !query ||
        resource.title.toLowerCase().includes(query) ||
        resource.description.toLowerCase().includes(query) ||
        resource.category.toLowerCase().includes(query)

      const matchesCategory =
        category === 'All' || resource.category === category

      const matchesType =
        type === 'All' || resource.type === type

      return matchesSearch && matchesCategory && matchesType
    })
  }, [resources, search, category, type])

  const isFiltering =
    search.trim() !== '' || category !== 'All' || type !== 'All'

  const recommended = filteredResources.filter(
    resource => resource.recommended
  )

  const recentlyAdded = filteredResources

  function openResource(resource: Resource) {
    setSelectedResource(resource)
  }

  function formatDate(date: string) {
    return new Date(`${date}T00:00:00`).toLocaleDateString('en', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  if (loading) {
    return (
      <main className="resources-content">
        <p>Loading your resources...</p>
      </main>
    )
  }

  if (error) {
    return (
      <main className="resources-content">
        <p role="alert">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
        >
          Try again
        </button>
      </main>
    )
  }

  return (
    <main className="resources-content">
      <section className="resources-heading">
        <span className="resources-eyebrow">YOUR GREEN LIBRARY</span>
        <h1>Learn something new.</h1>
        <p>
          Explore practical guides, helpful ideas, and knowledge
          for a more sustainable everyday life.
        </p>
      </section>

      <section className="resources-search-section">
        <label className="resources-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            placeholder="Search articles, guides, and topics..."
            value={search}
            onChange={event => setSearch(event.target.value)}
            aria-label="Search resources"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </label>

        <div className="resources-filter-group">
          <span className="resources-filter-label">Explore topics</span>
          <div className="resources-category-filters">
            {categories.map(item => (
              <button
                type="button"
                key={item}
                className={`resources-filter-chip ${
                  category === item ? 'active' : ''
                }`}
                onClick={() => setCategory(item)}
                aria-pressed={category === item}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="resources-filter-group">
          <span className="resources-filter-label">Content type</span>
          <div className="resources-category-filters">
            {resourceTypes.map(item => (
              <button
                type="button"
                key={item}
                className={`resources-type-chip ${
                  type === item ? 'active' : ''
                }`}
                onClick={() => setType(item)}
                aria-pressed={type === item}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </section>

      {!isFiltering && recommended.length > 0 && (
        <section className="resources-section">
          <div className="resources-section-heading">
            <div>
              <span className="resources-eyebrow">PICKED FOR YOU</span>
              <h2>Recommended for you</h2>
            </div>
            <span className="resources-section-count">
              {recommended.length} resources
            </span>
          </div>

          <div className="resources-featured-grid">
            {recommended.slice(0, 2).map(resource => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                featured
                onOpen={openResource}
              />
            ))}
          </div>
        </section>
      )}

      <section className="resources-section">
        <div className="resources-section-heading">
          <div>
            <span className="resources-eyebrow">
              {isFiltering ? 'SEARCH RESULTS' : 'KEEP EXPLORING'}
            </span>
            <h2>
              {isFiltering ? 'Matching resources' : 'Recently added'}
            </h2>
          </div>
          <span className="resources-section-count">
            {recentlyAdded.length} resources
          </span>
        </div>

        {recentlyAdded.length > 0 ? (
          <div className="resources-grid">
            {recentlyAdded.map(resource => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                onOpen={openResource}
              />
            ))}
          </div>
        ) : (
          <div className="resources-empty">
            <span>🔎</span>
            <h3>No resources found</h3>
            <p>
              Try another search term or change your filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setCategory('All')
                setType('All')
              }}
            >
              Clear all filters
            </button>
          </div>
        )}
      </section>

      {selectedResource && (
        <div
          className="resource-modal-overlay"
          onClick={() => setSelectedResource(null)}
        >
          <article
            className="resource-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="resource-detail-title"
            onClick={event => event.stopPropagation()}
          >
            <button
              type="button"
              className="resource-modal-close"
              onClick={() => setSelectedResource(null)}
              aria-label="Close resource"
            >
              ×
            </button>

            <div className="resource-detail-art">
              <span>{selectedResource.image}</span>
            </div>

            <div className="resource-detail-meta">
              <span>{selectedResource.type}</span>
              <span>{selectedResource.category}</span>
              <span>{selectedResource.readTime} min read</span>
            </div>

            <h2 id="resource-detail-title">
              {selectedResource.title}
            </h2>

            <p className="resource-detail-description">
              {selectedResource.description}
            </p>

            <div className="resource-detail-content">
              {selectedResource.content}
            </div>

            <span className="resource-detail-date">
              Published {formatDate(selectedResource.publishedAt)}
            </span>
          </article>
        </div>
      )}
    </main>
  )
}

function ResourceCard({
  resource,
  featured = false,
  onOpen,
}: {
  resource: Resource
  featured?: boolean
  onOpen: (resource: Resource) => void
}) {
  const toneClass: Record<ResourceCategory, string> = {
    Recycling: 'sage',
    Energy: 'yellow',
    Food: 'peach',
    Transportation: 'blue',
  }

  return (
    <article
      className={`resource-card ${featured ? 'featured' : ''}`}
    >
      <div className={`resource-card-art ${toneClass[resource.category]}`}>
        <span>{resource.image}</span>
        <span className="resource-card-type">{resource.type}</span>
      </div>

      <div className="resource-card-body">
        <div className="resource-card-meta">
          <span>{resource.category}</span>
          <span>{resource.readTime} min read</span>
        </div>

        <h3>{resource.title}</h3>
        <p>{resource.description}</p>

        <button
          type="button"
          className="resource-card-link"
          onClick={() => onOpen(resource)}
        >
          Read resource <span aria-hidden="true">→</span>
        </button>
      </div>
    </article>
  )
}
