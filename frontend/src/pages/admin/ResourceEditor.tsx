
import { useEffect, useState } from 'react'
import {
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom'

import {
  archiveAdminResource,
  createAdminResource,
  createAdminResourceDraft,
  deleteAdminResourceDraft,
  getAdminResourceCategories,
  getAdminResources,
  getAdminResourceVersion,
  publishAdminResource,
  saveAdminResourceDraft,
} from '../../services/adminResourceService'

import type {
  AdminResource,
  AdminResourceCategory,
  AdminResourceVersion,
  AdminResourceVersionDetail,
  ResourceFormat,
  ResourceEditorialType,
} from '../../types/adminResource'

import '../../styles/admin/ResourceEditor.css'

export default function ResourceEditor() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()

  const versionId = searchParams.get('versionId')
  const isNew = !id

  const [categories, setCategories] = useState<AdminResourceCategory[]>([])
  const [resource, setResource] = useState<AdminResource | null>(null)
  const [versions, setVersions] = useState<AdminResourceVersion[]>([])
  const [detail, setDetail] = useState<AdminResourceVersionDetail | null>(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [format, setFormat] = useState<ResourceFormat>('article')
  const [editorialType, setEditorialType] =
    useState<ResourceEditorialType>('article')
  const [videoUrl, setVideoUrl] = useState('')
  const [externalUrl, setExternalUrl] = useState('')
  const [thumbnailPath, setThumbnailPath] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')

  const selectedVersion = detail?.version ?? null
  const isDraft = selectedVersion?.status === 'draft'
  const isReadOnly = !isNew && !isDraft
  const hasDraft = versions.some(version => version.status === 'draft')
  const isArchived = !!resource?.archived_at

  // ---------------------------------------------
  // Load editor
  // ---------------------------------------------

  useEffect(() => {
    async function loadEditor() {
      try {
        setLoading(true)
        setError('')

        const [categoryData, resourceData] = await Promise.all([
          getAdminResourceCategories(),
          isNew ? Promise.resolve([]) : getAdminResources(),
        ])

        const activeCategories = categoryData.filter(
          category => category.is_active
        )

        setCategories(activeCategories)

        if (isNew) {
          setCategoryId(activeCategories[0]?.id ?? '')
          setResource(null)
          setVersions([])
          setDetail(null)
          return
        }

        const foundResource = resourceData.find(
          item => item.id === id
        )

        if (!foundResource) {
          throw new Error('Resource not found.')
        }

        setResource(foundResource)
        setVersions(foundResource.versions)

        const requestedVersion = versionId
          ? foundResource.versions.find(
              version => version.id === versionId
            )
          : undefined

        if (versionId && !requestedVersion) {
          throw new Error(
            'The selected version does not belong to this resource.'
          )
        }

        const initialVersion =
          requestedVersion ??
          foundResource.versions.find(
            version => version.status === 'draft'
          ) ??
          foundResource.versions.find(
            version =>
              version.id === foundResource.current_published_version_id
          ) ??
          foundResource.versions[0]

        if (!initialVersion) {
          throw new Error('This resource has no versions.')
        }

        const versionData = await getAdminResourceVersion(
          initialVersion.id
        )

        setDetail(versionData)
        setFormFromVersion(versionData)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not load resource editor.'
        )
      } finally {
        setLoading(false)
      }
    }

    void loadEditor()
  }, [id, versionId, isNew])

  function setFormFromVersion(data: AdminResourceVersionDetail) {
    setTitle(data.version.title)
    setDescription(data.version.description)
    setCategoryId(data.version.category_id)
    setFormat(data.version.format)
    setEditorialType(data.version.editorial_type)
    setVideoUrl(data.version.video_url ?? '')
    setExternalUrl(data.version.external_url ?? '')
    setThumbnailPath(data.version.thumbnail_path ?? '')
  }

  // ---------------------------------------------
  // Load a selected version
  // ---------------------------------------------

  async function handleSelectVersion(nextVersionId: string) {
    if (!nextVersionId || nextVersionId === versionId) return

    if (
      !window.confirm(
        'Switch versions? Any unsaved changes in the current form will be lost.'
      )
    ) {
      return
    }

    setSearchParams({ versionId: nextVersionId })
  }

  // ---------------------------------------------
  // Create a draft from the selected version
  // ---------------------------------------------

  async function handleCreateDraft() {
    if (!detail || !resource) return

    if (hasDraft) {
      setError('A draft already exists for this resource.')
      return
    }

    if (detail.version.status === 'draft') {
      setError('This version is already a draft.')
      return
    }

    if (
      !window.confirm(
        `Create a new draft based on version ${detail.version.version_number}?`
      )
    ) {
      return
    }

    try {
      setWorking(true)
      setError('')

      const newVersionId = await createAdminResourceDraft(
        detail.version.id
      )

      setSearchParams({ versionId: newVersionId })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not create a new draft.'
      )
    } finally {
      setWorking(false)
    }
  }

  // ---------------------------------------------
  // Save draft
  // ---------------------------------------------

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')

      if (!categoryId) {
        throw new Error('Please select a category.')
      }

      const input = {
        title: title.trim(),
        description: description.trim(),
        category_id: categoryId,
        format,
        editorial_type: editorialType,
        thumbnail_path: thumbnailPath.trim() || null,
        video_url: format === 'video' ? videoUrl.trim() || null : null,
        external_url:
          format === 'external_link' ? externalUrl.trim() || null : null,
      }

      if (isNew) {
        const result = await createAdminResource(input)

        navigate(
          `/admin/resources/${result.resource_id}/edit?versionId=${result.version_id}`,
          { replace: true }
        )
        return
      }

      if (!versionId || !detail || !isDraft) {
        throw new Error('Only a draft version can be saved.')
      }

      // Preserve article content until the section editor is implemented.
      const sections = detail.sections.map((section, index) => ({
        heading: section.heading,
        body: section.body,
        image_path: section.image_path,
        display_order: index,
      }))

      const references = detail.references.map(reference => ({
        kind: reference.kind,
        label: reference.label,
        url: reference.url,
        display_order: reference.display_order,
        section_index:
          reference.section_id === null
            ? null
            : detail.sections.findIndex(
                section => section.id === reference.section_id
              ),
      }))

      await saveAdminResourceDraft({
        version_id: versionId,
        ...input,
        sections,
        references,
      })

      alert('Draft saved successfully.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save resource draft.'
      )
    } finally {
      setSaving(false)
    }
  }

  // ---------------------------------------------
  // Publish draft
  // ---------------------------------------------

  async function handlePublish() {
    if (!detail || !isDraft) return

    if (
      !window.confirm(
        'Publish this draft? It will become the current version visible to students.'
      )
    ) {
      return
    }

    try {
      setWorking(true)
      setError('')

      await publishAdminResource(detail.version.id)

      alert(
        isArchived
          ? 'Resource published and restored successfully.'
          : 'Resource published successfully.'
      )

      window.location.reload()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not publish this resource.'
      )
    } finally {
      setWorking(false)
    }
  }

  // ---------------------------------------------
  // Delete draft
  // ---------------------------------------------

  async function handleDeleteDraft() {
    if (!detail || !isDraft || !resource) return

    if (
      !window.confirm(
        `Delete draft version ${detail.version.version_number}? This cannot be undone.`
      )
    ) {
      return
    }

    try {
      setWorking(true)
      setError('')

      await deleteAdminResourceDraft(detail.version.id)

      const remainingVersions = versions.filter(
        version => version.id !== detail.version.id
      )

      const fallbackVersion =
        remainingVersions.find(
          version =>
            version.id === resource.current_published_version_id
        ) ??
        remainingVersions[0]

      if (!fallbackVersion) {
        navigate('/admin/resources')
        return
      }

      setSearchParams({ versionId: fallbackVersion.id })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not delete this draft.'
      )
    } finally {
      setWorking(false)
    }
  }

  // ---------------------------------------------
  // Archive resource identity
  // ---------------------------------------------

  async function handleArchive() {
    if (!resource || isArchived) return

    if (
      !window.confirm(
        'Archive this resource? Students will no longer be able to access it.'
      )
    ) {
      return
    }

    try {
      setWorking(true)
      setError('')

      await archiveAdminResource(resource.id)

      alert('Resource archived successfully.')
      navigate('/admin/resources')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not archive this resource.'
      )
    } finally {
      setWorking(false)
    }
  }

  // ---------------------------------------------
  // Render
  // ---------------------------------------------

  if (loading) {
    return (
      <div className="resource-editor-loading">
        Loading editor...
      </div>
    )
  }

  if (error && !detail && !isNew) {
    return (
      <div className="resource-editor-page">
        <p className="resource-editor-error">{error}</p>
        <button
          type="button"
          onClick={() => navigate('/admin/resources')}
        >
          Back to Resources
        </button>
      </div>
    )
  }

  return (
    <div className="resource-editor-page">
      <div className="resource-editor-header">
        <div>
          <button
            type="button"
            className="resource-editor-back"
            onClick={() => navigate('/admin/resources')}
          >
            ← Back to Resources
          </button>

          <h1>
            {isNew ? 'Create Resource' : 'Resource Editor'}
          </h1>

          <p>
            {isNew
              ? 'Create a new resource.'
              : 'Manage this resource and its versions.'}
          </p>
        </div>
      </div>

      {error && (
        <div className="resource-editor-error" role="alert">
          {error}
        </div>
      )}

      {!isNew && resource && detail && (
        <section className="resource-editor-card">
          <h2>Version Management</h2>

          {isArchived && (
            <p>
              This resource is archived. Students cannot access it.
              Publishing a draft will restore it.
            </p>
          )}

          <label>
            Select Version
            <select
              value={detail.version.id}
              onChange={event =>
                void handleSelectVersion(event.target.value)
              }
              disabled={working || saving}
            >
              {versions
                .slice()
                .sort(
                  (a, b) => b.version_number - a.version_number
                )
                .map(version => (
                  <option key={version.id} value={version.id}>
                    Version {version.version_number} — {version.status}
                    {version.id === resource.current_published_version_id
                      ? ' (Current)'
                      : ''}
                  </option>
                ))}
            </select>
          </label>

          <p>
            Selected version: <strong>Version {detail.version.version_number}</strong>
            {' — '}
            {detail.version.status}
          </p>

          <div className="resource-editor-actions">
            {detail.version.status !== 'draft' && !hasDraft && (
              <button
                type="button"
                className="resource-editor-save"
                onClick={() => void handleCreateDraft()}
                disabled={working}
              >
                Create Draft from This Version
              </button>
            )}

            {hasDraft && detail.version.status !== 'draft' && (
              <p>A draft already exists for this resource.</p>
            )}

            {isDraft && (
              <>
                <button
                  type="button"
                  className="resource-editor-save"
                  onClick={() => void handlePublish()}
                  disabled={working || saving}
                >
                  Publish Draft
                </button>

                <button
                  type="button"
                  className="resource-editor-cancel"
                  onClick={() => void handleDeleteDraft()}
                  disabled={working || saving}
                >
                  Delete Draft
                </button>
              </>
            )}

            {!isArchived && (
              <button
                type="button"
                className="resource-editor-cancel"
                onClick={() => void handleArchive()}
                disabled={working || saving}
              >
                Archive Resource
              </button>
            )}
          </div>
        </section>
      )}

      {isReadOnly && (
        <div className="resource-editor-error">
          This version is read-only. Create a draft to make changes.
        </div>
      )}

      <form onSubmit={handleSubmit} className="resource-editor-form">
        <section className="resource-editor-card">
          <h2>Basic Information</h2>

          <label>
            Title
            <input
              value={title}
              onChange={event => setTitle(event.target.value)}
              required
              maxLength={200}
              placeholder="Enter resource title"
              disabled={isReadOnly || saving}
            />
          </label>

          <label>
            Description
            <textarea
              value={description}
              onChange={event => setDescription(event.target.value)}
              required
              rows={4}
              placeholder="Briefly describe this resource"
              disabled={isReadOnly || saving}
            />
          </label>

          <div className="resource-editor-field-grid">
            <label>
              Category
              <select
                value={categoryId}
                onChange={event => setCategoryId(event.target.value)}
                required
                disabled={isReadOnly || saving}
              >
                <option value="">Select category</option>
                {categories.map(category => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Editorial Type
              <select
                value={editorialType}
                onChange={event =>
                  setEditorialType(
                    event.target.value as ResourceEditorialType
                  )
                }
                disabled={isReadOnly || saving}
              >
                <option value="article">Article</option>
                <option value="guide">Guide</option>
                <option value="update">Update</option>
              </select>
            </label>
          </div>
        </section>

        <section className="resource-editor-card">
          <h2>Resource Format</h2>

          <label>
            Format
            <select
              value={format}
              onChange={event =>
                setFormat(event.target.value as ResourceFormat)
              }
              disabled={isReadOnly || saving}
            >
              <option value="article">In-app Article</option>
              <option value="video">External Video</option>
              <option value="external_link">External Link</option>
            </select>
          </label>

          {format === 'video' && (
            <label>
              Video URL
              <input
                type="url"
                value={videoUrl}
                onChange={event => setVideoUrl(event.target.value)}
                required
                placeholder="https://..."
                disabled={isReadOnly || saving}
              />
            </label>
          )}

          {format === 'external_link' && (
            <label>
              Destination URL
              <input
                type="url"
                value={externalUrl}
                onChange={event => setExternalUrl(event.target.value)}
                required
                placeholder="https://..."
                disabled={isReadOnly || saving}
              />
            </label>
          )}

          <label>
            Thumbnail Path (optional)
            <input
              value={thumbnailPath}
              onChange={event => setThumbnailPath(event.target.value)}
              placeholder="Image storage path (upload feature comes later)"
              disabled={isReadOnly || saving}
            />
          </label>
        </section>

        {format === 'article' && (
          <section className="resource-editor-card">
            <h2>Article Content</h2>
            <p>
              The section and reference editor will be added next.
              {detail
                ? ` This version currently has ${detail.sections.length} section(s) and ${detail.references.length} reference(s).`
                : ' You can create the draft first; it will need at least one section before publishing.'}
            </p>
          </section>
        )}

        <div className="resource-editor-actions">
          <button
            type="button"
            className="resource-editor-cancel"
            onClick={() => navigate('/admin/resources')}
          >
            Back
          </button>

          {!isReadOnly && (
            <button
              type="submit"
              className="resource-editor-save"
              disabled={saving || working || categories.length === 0}
            >
              {saving
                ? 'Saving...'
                : isNew
                  ? 'Create Draft'
                  : 'Save Draft'}
            </button>
          )}
        </div>
      </form>
    </div>
  )
}
