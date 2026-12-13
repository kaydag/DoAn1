
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  archiveAdminResource,
  createAdminResourceDraft,
  getAdminResourceCategories,
  getAdminResources,
} from '../../services/adminResourceService'

import type {
  AdminResource,
  AdminResourceCategory,
  AdminResourceVersion,
} from '../../types/adminResource'

import '../../styles/admin/ResourceManagement.css'

type StatusFilter = 'all' | 'published' | 'draft' | 'archived' | 'unpublished'

export default function ResourceManagement() {
  const navigate = useNavigate()

  const [resources, setResources] = useState<AdminResource[]>([])
  const [categories, setCategories] = useState<AdminResourceCategory[]>([])

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [workingId, setWorkingId] = useState<string | null>(null)

  async function loadData() {
    try {
      setLoading(true)
      setError('')

      const [resourceData, categoryData] = await Promise.all([
        getAdminResources(),
        getAdminResourceCategories(),
      ])

      setResources(resourceData)
      setCategories(categoryData)
    } catch (err) {
      console.error('Failed to load admin resources:', err)
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load resources.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  function getPublishedVersion(
    resource: AdminResource
  ): AdminResourceVersion | undefined {
    return resource.versions.find(
      version => version.id === resource.current_published_version_id
    )
  }

  function getDraftVersion(
    resource: AdminResource
  ): AdminResourceVersion | undefined {
    return resource.versions.find(
      version => version.status === 'draft'
    )
  }

  function getDisplayVersion(
    resource: AdminResource
  ): AdminResourceVersion | undefined {
    return getDraftVersion(resource) ?? getPublishedVersion(resource)
  }

  function getCategoryName(categoryId: string | undefined) {
    if (!categoryId) return 'Uncategorized'

    return (
      categories.find(category => category.id === categoryId)?.name
      ?? 'Unknown category'
    )
  }

  const filteredResources = useMemo(() => {
    const query = search.trim().toLowerCase()

    return resources.filter(resource => {
      const displayVersion = getDisplayVersion(resource)
      const publishedVersion = getPublishedVersion(resource)
      const draftVersion = getDraftVersion(resource)

      const matchesSearch =
        !query ||
        displayVersion?.title.toLowerCase().includes(query) ||
        displayVersion?.description.toLowerCase().includes(query)

      const matchesCategory =
        categoryFilter === 'all' ||
        displayVersion?.category_id === categoryFilter

      let matchesStatus = true

      switch (statusFilter) {
        case 'published':
          matchesStatus = !!publishedVersion && !resource.archived_at
          break

        case 'draft':
          matchesStatus = !!draftVersion && !resource.archived_at
          break

        case 'archived':
          matchesStatus = !!resource.archived_at
          break

        case 'unpublished':
          matchesStatus =
            !publishedVersion && !draftVersion && !resource.archived_at
          break
      }

      return matchesSearch && matchesCategory && matchesStatus
    })
  }, [resources, search, categoryFilter, statusFilter])

  async function handleEdit(resource: AdminResource) {
    const draft = getDraftVersion(resource)

    if (draft) {
      navigate(
        `/admin/resources/${resource.id}/edit?versionId=${draft.id}`
      )
      return
    }

    const published = getPublishedVersion(resource)

    if (!published) {
      setActionError('This resource has no editable draft.')
      return
    }

    try {
      setWorkingId(resource.id)
      setActionError('')

      const newVersionId = await createAdminResourceDraft(published.id)

      navigate(
        `/admin/resources/${resource.id}/edit?versionId=${newVersionId}`
      )
    } catch (err) {
      console.error('Failed to create resource draft:', err)

      setActionError(
        err instanceof Error
          ? err.message
          : 'Unable to create a new draft.'
      )
    } finally {
      setWorkingId(null)
    }
  }

  async function handleArchive(resource: AdminResource) {
    const version = getDisplayVersion(resource)
    const title = version?.title ?? 'this resource'

    if (
      !window.confirm(
        `Archive "${title}"? Students will no longer be able to access it.`
      )
    ) {
      return
    }

    try {
      setWorkingId(resource.id)
      setActionError('')

      await archiveAdminResource(resource.id)
      await loadData()
    } catch (err) {
      console.error('Failed to archive resource:', err)

      setActionError(
        err instanceof Error
          ? err.message
          : 'Unable to archive this resource.'
      )
    } finally {
      setWorkingId(null)
    }
  }

  function formatDate(date: string | null | undefined) {
    if (!date) return 'Not published'

    return new Date(date).toLocaleDateString('en', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  function getStatus(resource: AdminResource) {
    if (resource.archived_at) return 'Archived'
    if (getDraftVersion(resource)) return 'Draft'
    if (getPublishedVersion(resource)) return 'Published'
    return 'Unpublished'
  }

  if (loading) {
    return (
      <main className="admin-resources-page">
        <p className="admin-resources-message">Loading resources...</p>
      </main>
    )
  }

  if (error) {
    return (
      <main className="admin-resources-page">
        <h1>Resources & News</h1>

        <p className="admin-resources-error" role="alert">
          {error}
        </p>

        <button
          type="button"
          className="admin-resource-primary-button"
          onClick={() => void loadData()}
        >
          Try again
        </button>
      </main>
    )
  }

  return (
    <main className="admin-resources-page">
      <header className="admin-resources-header">
        <div>
          <span className="admin-resources-eyebrow">
            CONTENT MANAGEMENT
          </span>

          <h1>Resources & News</h1>

          <p>
            Create and manage educational articles, guides, videos,
            and external resources.
          </p>
        </div>

        <button
          type="button"
          className="admin-resource-primary-button"
          onClick={() => navigate('/admin/resources/new')}
        >
          + Create resource
        </button>
      </header>

      {actionError && (
        <div className="admin-resources-error" role="alert">
          {actionError}

          <button
            type="button"
            onClick={() => setActionError('')}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      <section className="admin-resource-stats">
        <div className="admin-resource-stat">
          <span>Total resources</span>
          <strong>{resources.length}</strong>
        </div>

        <div className="admin-resource-stat">
          <span>Published</span>
          <strong>
            {
              resources.filter(
                resource =>
                  !!getPublishedVersion(resource) && !resource.archived_at
              ).length
            }
          </strong>
        </div>

        <div className="admin-resource-stat">
          <span>Drafts</span>
          <strong>
            {
              resources.filter(
                resource =>
                  !!getDraftVersion(resource) && !resource.archived_at
              ).length
            }
          </strong>
        </div>

        <div className="admin-resource-stat">
          <span>Archived</span>
          <strong>
            {resources.filter(resource => !!resource.archived_at).length}
          </strong>
        </div>
      </section>

      <section className="admin-resource-list-panel">
        <div className="admin-resource-list-heading">
          <div>
            <h2>All resources</h2>
            <span>{filteredResources.length} results</span>
          </div>

          <button
            type="button"
            className="admin-resource-refresh-button"
            onClick={() => void loadData()}
          >
            ↻ Refresh
          </button>
        </div>

        <div className="admin-resource-filters">
          <input
            type="search"
            placeholder="Search by title or description..."
            value={search}
            onChange={event => setSearch(event.target.value)}
            aria-label="Search resources"
          />

          <select
            value={categoryFilter}
            onChange={event => setCategoryFilter(event.target.value)}
            aria-label="Filter by category"
          >
            <option value="all">All categories</option>

            {categories.map(category => (
              <option key={category.id} value={category.id}>
                {category.name}
                {!category.is_active ? ' (Inactive)' : ''}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={event =>
              setStatusFilter(event.target.value as StatusFilter)
            }
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="unpublished">Unpublished</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        {filteredResources.length === 0 ? (
          <div className="admin-resource-empty">
            <span>📚</span>
            <h3>No resources found</h3>
            <p>Try changing your search or filters.</p>
          </div>
        ) : (
          <div className="admin-resource-table-wrapper">
            <table className="admin-resource-table">
              <thead>
                <tr>
                  <th>Resource</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Last published</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredResources.map(resource => {
                  const version = getDisplayVersion(resource)
                  const published = getPublishedVersion(resource)
                  const status = getStatus(resource)
                  const busy = workingId === resource.id

                  return (
                    <tr key={resource.id}>
                      <td>
                        <div className="admin-resource-title-cell">
                          <strong>
                            {version?.title ?? 'Untitled resource'}
                          </strong>

                          <span>
                            {version
                              ? `Version ${version.version_number}`
                              : 'No version available'}
                          </span>
                        </div>
                      </td>

                      <td>
                        {getCategoryName(version?.category_id)}
                      </td>

                      <td>
                        {version?.editorial_type
                          ? version.editorial_type.replace('_', ' ')
                          : '—'}
                      </td>

                      <td>
                        <span
                          className={`admin-resource-status status-${status.toLowerCase()}`}
                        >
                          {status}
                        </span>
                      </td>

                      <td>
                        {formatDate(published?.published_at)}
                      </td>

                      <td>
                        <div className="admin-resource-actions">
                          {!resource.archived_at && (
                            <button
                              type="button"
                              className="admin-resource-edit-button"
                              disabled={busy}
                              onClick={() => void handleEdit(resource)}
                            >
                              {busy
                                ? 'Working...'
                                : getDraftVersion(resource)
                                  ? 'Edit draft'
                                  : published
                                    ? 'Create draft'
                                    : 'Edit'}
                            </button>
                          )}

                          {!resource.archived_at && (
                            <button
                              type="button"
                              className="admin-resource-archive-button"
                              disabled={busy}
                              onClick={() => void handleArchive(resource)}
                            >
                              Archive
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}
