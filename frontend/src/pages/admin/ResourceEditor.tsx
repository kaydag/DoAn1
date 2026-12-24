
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
  uploadResourceThumbnail,
} from '../../services/adminResourceService'

import { supabase } from '../../lib/supabase'

import type {
  AdminResource,
  AdminResourceCategory,
  AdminResourceVersion,
  AdminResourceVersionDetail,
  ResourceEditorialType,
  SaveResourceContentBlockInput,
  SaveResourceReferenceInput,
} from '../../types/adminResource'

import '../../styles/admin/ResourceEditor.css'

export default function ResourceEditor() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [, setSearchParams] = useSearchParams()

  const [searchParams] = useSearchParams()
  const versionId = searchParams.get('versionId')
  const isNew = !id

  const [categories, setCategories] = useState<AdminResourceCategory[]>([])
  const [resource, setResource] = useState<AdminResource | null>(null)
  const [versions, setVersions] = useState<AdminResourceVersion[]>([])
  const [detail, setDetail] = useState<AdminResourceVersionDetail | null>(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [editorialType, setEditorialType] =
    useState<ResourceEditorialType>('article')
  const [thumbnailPath, setThumbnailPath] = useState('')
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null)
  const [thumbnailUploaded, setThumbnailUploaded] = useState(false)
  const [thumbnailPreview, setThumbnailPreview] = useState('')
  const [thumbnailPreviewError, setThumbnailPreviewError] = useState('')
  const [uploadingThumbnail, setUploadingThumbnail] = useState(false)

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
    setEditorialType(data.version.editorial_type)
    setThumbnailPath(data.version.thumbnail_path ?? '')
    setThumbnailFile(null)
    setThumbnailUploaded(false)
    setThumbnailPreview('')
    setThumbnailPreviewError('')
  }

  // Show a local preview for a newly selected file.
  useEffect(() => {
    if (!thumbnailFile) return

    const objectUrl = URL.createObjectURL(thumbnailFile)
    setThumbnailPreview(objectUrl)
    setThumbnailPreviewError('')

    return () => URL.revokeObjectURL(objectUrl)
  }, [thumbnailFile])

  // Load the saved thumbnail preview from Storage.
  // Signed URLs also work when the bucket is private, provided the
  // authenticated user has permission to read the object.
  useEffect(() => {
    if (!thumbnailPath || thumbnailFile) {
      if (!thumbnailPath) setThumbnailPreview('')
      return
    }

    let cancelled = false

    async function loadThumbnailPreview() {
      const { data, error } = await supabase.storage
        .from('resource-images')
        .createSignedUrl(thumbnailPath, 60 * 60)

      if (cancelled) return

      if (error || !data?.signedUrl) {
        setThumbnailPreviewError(
          error?.message || 'Could not create a preview URL for this image.'
        )
        return
      }

      setThumbnailPreview(data.signedUrl)
      setThumbnailPreviewError('')
    }

    void loadThumbnailPreview()

    return () => {
      cancelled = true
    }
  }, [thumbnailPath, thumbnailFile])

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
  // Upload thumbnail
  // ---------------------------------------------

  async function handleThumbnailUpload() {
    if (!thumbnailFile || !resource || !detail || !isDraft) {
      setError('Create or select a saved draft before uploading a thumbnail.')
      return
    }

    try {
      setUploadingThumbnail(true)
      setError('')

      const uploadedPath = await uploadResourceThumbnail(
        thumbnailFile,
        resource.id,
        detail.version.id,
      )

      setThumbnailPath(uploadedPath)
      setThumbnailUploaded(true)
      setError('')

      // Confirm Storage can also read the uploaded object and create a
      // preview URL. Keep the local file preview if signing is not allowed.
      const { data: signedData, error: signedError } = await supabase.storage
        .from('resource-images')
        .createSignedUrl(uploadedPath, 60 * 60)

      if (signedError || !signedData?.signedUrl) {
        setThumbnailPreviewError(
          `Image uploaded, but preview access failed: ${signedError?.message || 'No preview URL returned.'}`
        )
      } else {
        setThumbnailPreview(signedData.signedUrl)
        setThumbnailPreviewError('')
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not upload thumbnail.',
      )
    } finally {
      setUploadingThumbnail(false)
    }
  }

  // ---------------------------------------------
  // Save metadata
  // ---------------------------------------------

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')

      if (thumbnailFile && !thumbnailUploaded) {
        throw new Error('Upload the selected thumbnail before saving the draft.')
      }

      if (!categoryId) {
        throw new Error('Please select a category.')
      }

      const input = {
        title: title.trim(),
        description: description.trim(),
        category_id: categoryId,
        editorial_type: editorialType,
        thumbnail_path: thumbnailPath.trim() || null,
      }

      if (!input.title) {
        throw new Error('Please enter a title.')
      }

      if (!input.description) {
        throw new Error('Please enter a description.')
      }

      // Creating a resource creates its permanent identity
      // and its first draft version.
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

      // Preserve the existing content blocks.
      // This screen edits metadata only.
      const contentBlocks: SaveResourceContentBlockInput[] =
        detail.content_blocks.map((block, index) => ({
          block_type: block.block_type,
          content: block.content,
          display_order: index,
        }))

      // Preserve references and their links to content blocks.
      // The RPC expects a zero-based content_block_index,
      // not the old section_id / section_index fields.
      const references: SaveResourceReferenceInput[] =
        detail.references.map(reference => {
          const contentBlockIndex =
            reference.content_block_id === null
              ? null
              : detail.content_blocks.findIndex(
                  block => block.id === reference.content_block_id
                )

          if (
            reference.content_block_id !== null &&
            contentBlockIndex === -1
          ) {
            throw new Error(
              'A reference points to a content block that could not be found.'
            )
          }

          return {
            kind: reference.kind,
            label: reference.label,
            url: reference.url,
            display_order: reference.display_order,
            content_block_index: contentBlockIndex,
          }
        })

      await saveAdminResourceDraft({
        version_id: versionId,
        ...input,
        content_blocks: contentBlocks,
        references,
      })

      // Refresh the selected version so the editor reflects
      // the saved database values.
      const updatedDetail = await getAdminResourceVersion(versionId)
      setDetail(updatedDetail)
      setFormFromVersion(updatedDetail)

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
            Selected version:{' '}
            <strong>Version {detail.version.version_number}</strong>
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

          <div className="resource-editor-thumbnail">
            <div className="resource-editor-thumbnail-heading">
              <div>
                <h3>Thumbnail image</h3>
                <p>Choose an image to represent this resource.</p>
              </div>
              {thumbnailUploaded && (
                <span className="resource-thumbnail-status">
                  <span aria-hidden="true">✓</span> Uploaded
                </span>
              )}
            </div>

            {thumbnailPreview ? (
              <div className="resource-thumbnail-preview-card">
                <img
                  src={thumbnailPreview}
                  alt="Resource thumbnail preview"
                  className="resource-editor-thumbnail-preview"
                  onError={() => {
                    setThumbnailPreviewError(
                      'The preview image could not be loaded. Check Storage read permissions and the image path.'
                    )
                  }}
                />
                <div className="resource-thumbnail-preview-overlay">
                  <span>{thumbnailFile?.name ?? 'Current thumbnail'}</span>
                </div>
              </div>
            ) : (
              <div className="resource-thumbnail-empty">
                <span className="resource-thumbnail-image-icon" aria-hidden="true">
                  ▧
                </span>
                <strong>No thumbnail selected</strong>
                <span>Your image preview will appear here.</span>
              </div>
            )}

            <div className="resource-thumbnail-controls">
              <label
                htmlFor="resource-thumbnail"
                className={`resource-thumbnail-choose ${
                  isReadOnly || saving || working || uploadingThumbnail || isNew
                    ? 'is-disabled'
                    : ''
                }`}
              >
                <input
                  id="resource-thumbnail"
                  className="resource-thumbnail-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={event => {
                    const file = event.target.files?.[0] ?? null
                    setThumbnailFile(file)
                    setThumbnailUploaded(false)
                    setThumbnailPreviewError('')
                    if (file) setError('')
                  }}
                  disabled={
                    isReadOnly ||
                    saving ||
                    working ||
                    uploadingThumbnail ||
                    isNew
                  }
                />
                {thumbnailFile ? 'Choose another image' : 'Choose image'}
              </label>

              {!isNew && isDraft && (
                <button
                  type="button"
                  className="resource-thumbnail-upload"
                  onClick={() => void handleThumbnailUpload()}
                  disabled={
                    !thumbnailFile ||
                    thumbnailUploaded ||
                    uploadingThumbnail ||
                    saving ||
                    working
                  }
                >
                  {uploadingThumbnail
                    ? 'Uploading...'
                    : thumbnailUploaded
                      ? 'Uploaded'
                      : 'Upload image'}
                </button>
              )}
            </div>

            <p className="resource-editor-hint">
              JPG, PNG, or WebP · Maximum 5 MB.
              {!isNew && isDraft
                ? ' Upload the image, then click Save Draft to store its path.'
                : ' Create the resource draft first to enable image upload.'}
            </p>

            {thumbnailPreviewError && (
              <p className="resource-editor-error" role="alert">
                {thumbnailPreviewError}
              </p>
            )}

            {thumbnailPath && (
              <p className="resource-editor-hint">
                Storage path: {thumbnailPath}
              </p>
            )}
          </div>
        </section>

        {!isNew && detail && (
          <section className="resource-editor-card">
            <h2>Content</h2>
            <p>
              This version contains {detail.content_blocks.length}{' '}
              content block(s) and {detail.references.length}{' '}
              reference(s).
            </p>

            <button
              type="button"
              className="resource-editor-manage-content"
              onClick={() =>
                navigate(
                  `/admin/resources/${id}/content?versionId=${detail.version.id}`
                )
              }
            >
              {isDraft ? 'Manage Content' : 'View Content'}
            </button>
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
