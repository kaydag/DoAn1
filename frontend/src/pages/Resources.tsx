
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getResources,
  getResourceCategories,
  type Resource,
  type ResourceCategory,
} from '../services/resourceService'
import '../styles/Resources.css'

type CategoryFilter = 'All' | string
type TypeFilter = 'All' | string

export default function Resources() {
  const navigate = useNavigate()

  const [resources, setResources] = useState<Resource[]>([])
  const [categories, setCategories] = useState<ResourceCategory[]>([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('All')
  const [type, setType] = useState<TypeFilter>('All')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadResources() {
      try {
        setLoading(true)
        setError('')

        const [resourceData, categoryData] = await Promise.all([
          getResources(),
          getResourceCategories(),
        ])

        if (isMounted) {
          setResources(resourceData.resources)
          setCategories(categoryData)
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

  // Get available content types from the resources currently loaded.
  const resourceTypes = useMemo(() => {
    return [...new Set(resources.map(resource => resource.type))]
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b))
  }, [resources])

  const filteredResources = useMemo(() => {
    const query = search.trim().toLowerCase()

    return resources.filter(resource => {
      const matchesSearch =
        !query ||
        resource.title.toLowerCase().includes(query) ||
        resource.description.toLowerCase().includes(query) ||
        resource.category.toLowerCase().includes(query)

      const matchesCategory =
        category === 'All' || resource.categoryId === category

      const matchesType =
        type === 'All' || resource.type === type

      return matchesSearch && matchesCategory && matchesType
    })
  }, [resources, search, category, type])

  const isFiltering =
    search.trim() !== '' || category !== 'All' || type !== 'All'

  function openResource(resource: Resource) {
    navigate(`/resources-news/${resource.id}`)
  }

  function clearFilters() {
    setSearch('')
    setCategory('All')
    setType('All')
  }

  function formatDate(date: string) {
    if (!date) return ''

    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) return ''

    return parsedDate.toLocaleDateString('en', {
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
            <button
              type="button"
              className={`resources-filter-chip ${
                category === 'All' ? 'active' : ''
              }`}
              onClick={() => setCategory('All')}
              aria-pressed={category === 'All'}
            >
              All
            </button>

            {categories.map(item => (
              <button
                type="button"
                key={item.id}
                className={`resources-filter-chip ${
                  category === item.id ? 'active' : ''
                }`}
                onClick={() => setCategory(item.id)}
                aria-pressed={category === item.id}
              >
                {item.name}
              </button>
            ))}
          </div>
        </div>

        <div className="resources-filter-group">
          <span className="resources-filter-label">Content type</span>

          <div className="resources-category-filters">
            <button
              type="button"
              className={`resources-type-chip ${
                type === 'All' ? 'active' : ''
              }`}
              onClick={() => setType('All')}
              aria-pressed={type === 'All'}
            >
              All
            </button>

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

      <section className="resources-section">
        <div className="resources-section-heading">
          <div>
            <span className="resources-eyebrow">
              {isFiltering ? 'SEARCH RESULTS' : 'KEEP EXPLORING'}
            </span>

            <h2>
              {isFiltering ? 'Matching resources' : 'Explore resources'}
            </h2>
          </div>

          <span className="resources-section-count">
            {filteredResources.length} resources
          </span>
        </div>

        {filteredResources.length > 0 ? (
          <div className="resources-grid">
            {filteredResources.map(resource => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                onOpen={openResource}
                formatDate={formatDate}
              />
            ))}
          </div>
        ) : (
          <div className="resources-empty">
            <span aria-hidden="true">⌕</span>
            <h3>No resources found</h3>
            <p>
              Try another search term or change your filters.
            </p>

            <button
              type="button"
              onClick={clearFilters}
            >
              Clear all filters
            </button>
          </div>
        )}
      </section>
    </main>
  )
}

function ResourceCard({
  resource,
  onOpen,
  formatDate,
}: {
  resource: Resource
  onOpen: (resource: Resource) => void
  formatDate: (date: string) => string
}) {
  return (
    <article className="resource-card">
      <div className="resource-card-art">
        {resource.imageUrl ? (
          <img
            src={resource.imageUrl}
            alt=""
            loading="lazy"
          />
        ) : (
          <div className="resource-card-placeholder" aria-hidden="true">
            <span>Green Habit</span>
          </div>
        )}

        <span className="resource-card-type">
          {resource.type}
        </span>
      </div>

      <div className="resource-card-body">
        <div className="resource-card-meta">
          <span>{resource.category}</span>

          {resource.publishedAt && (
            <span>{formatDate(resource.publishedAt)}</span>
          )}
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
