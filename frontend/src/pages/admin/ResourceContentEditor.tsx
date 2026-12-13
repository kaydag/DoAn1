
import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

import {
  getAdminResourceVersion,
  saveAdminResourceDraft,
} from '../../services/adminResourceService'

import {
  uploadResourceImage,
  getResourceStorageImageUrl,
} from '../../services/resourceStorageService'

import type {
  AdminResourceVersionDetail,
  ResourceBlockType,
  ResourceReferenceKind,
  TextBlockContent,
  ImageBlockContent,
  VideoBlockContent,
  LinkBlockContent,
  SaveResourceContentBlockInput,
  SaveResourceReferenceInput,
} from '../../types/adminResource'

import '../../styles/admin/ResourceContentEditor.css'

type DraftBlock =
  | { key: string; block_type: 'text'; content: TextBlockContent }
  | { key: string; block_type: 'image'; content: ImageBlockContent }
  | { key: string; block_type: 'video'; content: VideoBlockContent }
  | { key: string; block_type: 'link'; content: LinkBlockContent }

interface DraftReference {
  key: string
  kind: ResourceReferenceKind
  label: string
  url: string
  content_block_key: string | null
}

function createKey() {
  return crypto.randomUUID()
}

function createBlock(type: ResourceBlockType): DraftBlock {
  if (type === 'text') {
    return {
      key: createKey(),
      block_type: 'text',
      content: { heading: '', body: '' },
    }
  }

  if (type === 'image') {
    return {
      key: createKey(),
      block_type: 'image',
      content: { image_path: '', caption: '', alt_text: '' },
    }
  }

  if (type === 'video') {
    return {
      key: createKey(),
      block_type: 'video',
      content: { url: '', title: '', description: '' },
    }
  }

  return {
    key: createKey(),
    block_type: 'link',
    content: { url: '', title: '', description: '' },
  }
}

export default function ResourceContentEditor() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [searchParams] = useSearchParams()

  const versionId = searchParams.get('versionId')

  const [detail, setDetail] =
    useState<AdminResourceVersionDetail | null>(null)

  const [blocks, setBlocks] = useState<DraftBlock[]>([])
  const [references, setReferences] = useState<DraftReference[]>([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingKey, setUploadingKey] = useState<string | null>(null)

  // Keep uploaded filenames separately because the native file input resets.
  const [uploadedFileNames, setUploadedFileNames] = useState<
    Record<string, string>
  >({})

  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const isDraft = detail?.version.status === 'draft'
  const isReadOnly = !isDraft

  // ---------------------------------------------
  // Load content
  // ---------------------------------------------

  useEffect(() => {
    async function loadContent() {
      try {
        setLoading(true)
        setError('')

        if (!id || !versionId) {
          throw new Error('Resource ID or version ID is missing.')
        }

        const data = await getAdminResourceVersion(versionId)

        if (data.version.resource_id !== id) {
          throw new Error(
            'This version does not belong to the selected resource.'
          )
        }

        setDetail(data)

        setBlocks(
          data.content_blocks.map(block => ({
            key: block.id,
            block_type: block.block_type,
            content: block.content,
          })) as DraftBlock[]
        )

        setReferences(
          data.references.map(reference => {
            const attachedBlock =
              reference.content_block_id === null
                ? null
                : data.content_blocks.find(
                    block => block.id === reference.content_block_id
                  )

            return {
              key: reference.id,
              kind: reference.kind,
              label: reference.label,
              url: reference.url,
              content_block_key: attachedBlock?.id ?? null,
            }
          })
        )
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not load resource content.'
        )
      } finally {
        setLoading(false)
      }
    }

    void loadContent()
  }, [id, versionId])

  // ---------------------------------------------
  // Update individual blocks
  // ---------------------------------------------

  function updateTextBlock(
    key: string,
    changes: Partial<TextBlockContent>
  ) {
    setBlocks(current =>
      current.map(block =>
        block.key === key && block.block_type === 'text'
          ? { ...block, content: { ...block.content, ...changes } }
          : block
      )
    )
  }

  function updateImageBlock(
    key: string,
    changes: Partial<ImageBlockContent>
  ) {
    setBlocks(current =>
      current.map(block =>
        block.key === key && block.block_type === 'image'
          ? { ...block, content: { ...block.content, ...changes } }
          : block
      )
    )
  }

  function updateVideoBlock(
    key: string,
    changes: Partial<VideoBlockContent>
  ) {
    setBlocks(current =>
      current.map(block =>
        block.key === key && block.block_type === 'video'
          ? { ...block, content: { ...block.content, ...changes } }
          : block
      )
    )
  }

  function updateLinkBlock(
    key: string,
    changes: Partial<LinkBlockContent>
  ) {
    setBlocks(current =>
      current.map(block =>
        block.key === key && block.block_type === 'link'
          ? { ...block, content: { ...block.content, ...changes } }
          : block
      )
    )
  }

  // ---------------------------------------------
  // Add, remove and reorder blocks
  // ---------------------------------------------

  function handleAddBlock(type: ResourceBlockType) {
    setBlocks(current => [...current, createBlock(type)])
  }

  function handleRemoveBlock(key: string) {
    setBlocks(current =>
      current.filter(block => block.key !== key)
    )

    setUploadedFileNames(current => {
      const next = { ...current }
      delete next[key]
      return next
    })

    setReferences(current =>
      current.map(reference =>
        reference.content_block_key === key
          ? { ...reference, content_block_key: null }
          : reference
      )
    )
  }

  function handleMoveBlock(index: number, direction: -1 | 1) {
    const targetIndex = index + direction

    if (targetIndex < 0 || targetIndex >= blocks.length) return

    setBlocks(current => {
      const next = [...current]
      const [moved] = next.splice(index, 1)
      next.splice(targetIndex, 0, moved)
      return next
    })
  }

  // ---------------------------------------------
  // Image upload
  // ---------------------------------------------

  async function handleImageUpload(
    blockKey: string,
    file: File
  ) {
    if (!id) return

    try {
      setUploadingKey(blockKey)
      setError('')
      setMessage('')

      const path = await uploadResourceImage(id, file)

      updateImageBlock(blockKey, {
        image_path: path,
      })

      setUploadedFileNames(current => ({
        ...current,
        [blockKey]: file.name,
      }))

      setMessage('Image uploaded. Save the draft to keep this change.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not upload image.'
      )
    } finally {
      setUploadingKey(null)
    }
  }

  function getImageUrl(path: string) {
    return getResourceStorageImageUrl(path) ?? ''
  }

  function getImageFileName(block: Extract<DraftBlock, { block_type: 'image' }>) {
    if (uploadedFileNames[block.key]) {
      return uploadedFileNames[block.key]
    }

    if (!block.content.image_path) {
      return ''
    }

    return block.content.image_path.split('/').pop() ?? 'Uploaded image'
  }

  // ---------------------------------------------
  // References
  // ---------------------------------------------

  function handleAddReference() {
    setReferences(current => [
      ...current,
      {
        key: createKey(),
        kind: 'source',
        label: '',
        url: '',
        content_block_key: null,
      },
    ])
  }

  function updateReference(
    key: string,
    changes: Partial<DraftReference>
  ) {
    setReferences(current =>
      current.map(reference =>
        reference.key === key
          ? { ...reference, ...changes }
          : reference
      )
    )
  }

  function handleRemoveReference(key: string) {
    setReferences(current =>
      current.filter(reference => reference.key !== key)
    )
  }

  // ---------------------------------------------
  // Save draft
  // ---------------------------------------------

  async function handleSave() {
    if (!detail || !versionId || !isDraft) return

    try {
      setSaving(true)
      setError('')
      setMessage('')

      if (blocks.length === 0) {
        throw new Error('Please add at least one content block.')
      }

      for (const block of blocks) {
        if (block.block_type === 'text' && !block.content.body.trim()) {
          throw new Error('Text blocks cannot have empty content.')
        }

        if (
          block.block_type === 'image' &&
          !block.content.image_path.trim()
        ) {
          throw new Error('Please upload an image for every image block.')
        }

        if (
          (block.block_type === 'video' ||
            block.block_type === 'link') &&
          !block.content.url.trim()
        ) {
          throw new Error(
            `${block.block_type} blocks must have a URL.`
          )
        }
      }

      const contentBlocks: SaveResourceContentBlockInput[] =
        blocks.map((block, index) => ({
          block_type: block.block_type,
          content: block.content,
          display_order: index,
        }))

      const validReferences = references.filter(
        reference =>
          reference.label.trim() && reference.url.trim()
      )

      const savedReferences: SaveResourceReferenceInput[] =
        validReferences.map((reference, index) => {
          const contentBlockIndex =
            reference.content_block_key === null
              ? null
              : blocks.findIndex(
                  block => block.key === reference.content_block_key
                )

          if (
            reference.content_block_key !== null &&
            contentBlockIndex === -1
          ) {
            throw new Error(
              'A reference is attached to a missing content block.'
            )
          }

          return {
            kind: reference.kind,
            label: reference.label.trim(),
            url: reference.url.trim(),
            display_order: index,
            content_block_index: contentBlockIndex,
          }
        })

      await saveAdminResourceDraft({
        version_id: versionId,
        title: detail.version.title,
        description: detail.version.description,
        category_id: detail.version.category_id,
        editorial_type: detail.version.editorial_type,
        thumbnail_path: detail.version.thumbnail_path,
        content_blocks: contentBlocks,
        references: savedReferences,
      })

      const updated = await getAdminResourceVersion(versionId)

      setDetail(updated)

      setBlocks(
        updated.content_blocks.map(block => ({
          key: block.id,
          block_type: block.block_type,
          content: block.content,
        })) as DraftBlock[]
      )

      setReferences(
        updated.references.map(reference => {
          const attachedBlock =
            reference.content_block_id === null
              ? null
              : updated.content_blocks.find(
                  block => block.id === reference.content_block_id
                )

          return {
            key: reference.id,
            kind: reference.kind,
            label: reference.label,
            url: reference.url,
            content_block_key: attachedBlock?.id ?? null,
          }
        })
      )

      setMessage('Content draft saved successfully.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save resource content.'
      )
    } finally {
      setSaving(false)
    }
  }

  // ---------------------------------------------
  // Loading and error states
  // ---------------------------------------------

  if (loading) {
    return (
      <div className="resource-content-loading">
        Loading content editor...
      </div>
    )
  }

  if (!detail) {
    return (
      <div className="resource-content-page">
        <p className="resource-content-error">
          {error || 'Resource content could not be loaded.'}
        </p>

        <button
          type="button"
          onClick={() => navigate('/admin/resources')}
        >
          Back to Resources
        </button>
      </div>
    )
  }

  // ---------------------------------------------
  // Render
  // ---------------------------------------------

  return (
    <div className="resource-content-page">
      <header className="resource-content-header">
        <div>
          <button
            type="button"
            className="resource-content-back"
            onClick={() =>
              navigate(
                `/admin/resources/${id}/edit?versionId=${versionId}`
              )
            }
          >
            ← Back to Resource Editor
          </button>

          <h1>Content Editor</h1>

          <p>
            {detail.version.title} · Version {detail.version.version_number}
          </p>
        </div>

        <span
          className={`resource-content-status ${isDraft ? 'draft' : ''}`}
        >
          {detail.version.status}
        </span>
      </header>

      {error && (
        <div className="resource-content-error" role="alert">
          {error}
        </div>
      )}

      {message && (
        <div className="resource-content-message" role="status">
          {message}
        </div>
      )}

      {isReadOnly && (
        <div className="resource-content-notice">
          This version is read-only. Create a draft from the Resource Editor
          before making changes.
        </div>
      )}

      <div className="resource-content-layout">
        {/* Sidebar */}

        <aside className="resource-content-sidebar">
          <h3>Navigate</h3>

          <p>CONTENT BLOCKS</p>

          <nav>
            {blocks.map((block, index) => (
              <a
                key={block.key}
                href={`#block-${block.key}`}
                className={`resource-content-sidebar-link type-${block.block_type}`}
              >
                <span className="resource-content-sidebar-number">
                  {String(index + 1).padStart(2, '0')}
                </span>

                <span className="resource-content-sidebar-label">
                  {block.block_type.charAt(0).toUpperCase() +
                    block.block_type.slice(1)}
                </span>
              </a>
            ))}
          </nav>

          {blocks.length === 0 && (
            <p className="resource-content-sidebar-empty">
              No blocks yet.
            </p>
          )}

          <div className="resource-content-sidebar-divider" />

          <p>OTHER</p>

          <a
            href="#resource-references"
            className="resource-content-sidebar-link"
          >
            References & Credits
          </a>
        </aside>

        {/* Main editor */}

        <main className="resource-content-main">
          <section className="resource-content-card">
            <div className="resource-content-section-heading">
              <div>
                <h2>Content Blocks</h2>
                <p>Add and arrange the content students will see.</p>
              </div>

              <strong>{blocks.length} block(s)</strong>
            </div>

            {blocks.length === 0 && (
              <p className="resource-content-empty">
                No content blocks yet. Add your first block below.
              </p>
            )}

            {blocks.map((block, index) => (
              <article
                id={`block-${block.key}`}
                className="resource-content-block"
                key={block.key}
              >
                <div className="resource-content-block-heading">
                  <h3>
                    {index + 1}. {block.block_type.toUpperCase()}
                  </h3>

                  <div className="resource-content-block-actions">
                    <button
                      type="button"
                      onClick={() => handleMoveBlock(index, -1)}
                      disabled={isReadOnly || index === 0}
                    >
                      ↑
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMoveBlock(index, 1)}
                      disabled={isReadOnly || index === blocks.length - 1}
                    >
                      ↓
                    </button>

                    <button
                      type="button"
                      className="danger"
                      onClick={() => handleRemoveBlock(block.key)}
                      disabled={isReadOnly}
                    >
                      Remove
                    </button>
                  </div>
                </div>

                {/* Text block */}

                {block.block_type === 'text' && (
                  <>
                    <label>
                      Heading (optional)
                      <input
                        value={block.content.heading ?? ''}
                        disabled={isReadOnly}
                        onChange={event =>
                          updateTextBlock(block.key, {
                            heading: event.target.value,
                          })
                        }
                      />
                    </label>

                    <label>
                      Text
                      <textarea
                        rows={7}
                        value={block.content.body}
                        disabled={isReadOnly}
                        onChange={event =>
                          updateTextBlock(block.key, {
                            body: event.target.value,
                          })
                        }
                      />
                    </label>
                  </>
                )}

                {/* Image block */}

                {block.block_type === 'image' && (
                  <>
                    {block.content.image_path && (
                      <div className="resource-content-image-preview">
                        <img
                          src={getImageUrl(block.content.image_path)}
                          alt={
                            block.content.alt_text ||
                            'Resource image preview'
                          }
                        />
                      </div>
                    )}

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '12px',
                        margin: '12px 0 20px',
                      }}
                    >
                      <label
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '9px 16px',
                          border: '1px solid #3B7D4F',
                          borderRadius: '8px',
                          background: isReadOnly ? '#f0f0f0' : '#E9F0E4',
                          color: '#263E30',
                          fontWeight: 600,
                          cursor: isReadOnly ? 'not-allowed' : 'pointer',
                          opacity: isReadOnly ? 0.55 : 1,
                        }}
                      >
                        {uploadingKey === block.key
                          ? 'Uploading...'
                          : block.content.image_path
                            ? 'Replace Image'
                            : 'Choose Image'}

                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          disabled={
                            isReadOnly || uploadingKey === block.key
                          }
                          aria-label="Choose resource image"
                          style={{
                            position: 'absolute',
                            width: '1px',
                            height: '1px',
                            padding: 0,
                            margin: '-1px',
                            overflow: 'hidden',
                            clip: 'rect(0, 0, 0, 0)',
                            whiteSpace: 'nowrap',
                            border: 0,
                          }}
                          onChange={event => {
                            const file = event.target.files?.[0]

                            if (file) {
                              void handleImageUpload(block.key, file)
                            }

                            // Reset so the same file can be selected again.
                            event.target.value = ''
                          }}
                        />
                      </label>

                      <div style={{ minWidth: 0 }}>
                        {uploadingKey === block.key ? (
                          <p
                            style={{
                              margin: 0,
                              color: '#788579',
                              fontSize: '13px',
                            }}
                          >
                            Please wait while your image uploads.
                          </p>
                        ) : block.content.image_path ? (
                          <p
                            style={{
                              margin: 0,
                              color: '#3B7D4F',
                              fontSize: '13px',
                              overflowWrap: 'anywhere',
                            }}
                          >
                            <strong>Uploaded:</strong>{' '}
                            {getImageFileName(block)}
                          </p>
                        ) : (
                          <p
                            style={{
                              margin: 0,
                              color: '#788579',
                              fontSize: '13px',
                            }}
                          >
                            JPEG, PNG, WebP or GIF · Maximum 5 MB
                          </p>
                        )}
                      </div>
                    </div>

                    <label>
                      Alt Text
                      <input
                        value={block.content.alt_text ?? ''}
                        disabled={isReadOnly}
                        placeholder="Describe the image for accessibility"
                        onChange={event =>
                          updateImageBlock(block.key, {
                            alt_text: event.target.value,
                          })
                        }
                      />
                    </label>

                    <label>
                      Caption (optional)
                      <input
                        value={block.content.caption ?? ''}
                        disabled={isReadOnly}
                        onChange={event =>
                          updateImageBlock(block.key, {
                            caption: event.target.value,
                          })
                        }
                      />
                    </label>
                  </>
                )}

                {/* Video block */}

                {block.block_type === 'video' && (
                  <>
                    <label>
                      Video URL
                      <input
                        type="url"
                        value={block.content.url}
                        disabled={isReadOnly}
                        placeholder="https://..."
                        onChange={event =>
                          updateVideoBlock(block.key, {
                            url: event.target.value,
                          })
                        }
                      />
                    </label>

                    <label>
                      Title (optional)
                      <input
                        value={block.content.title ?? ''}
                        disabled={isReadOnly}
                        onChange={event =>
                          updateVideoBlock(block.key, {
                            title: event.target.value,
                          })
                        }
                      />
                    </label>

                    <label>
                      Description (optional)
                      <textarea
                        rows={3}
                        value={block.content.description ?? ''}
                        disabled={isReadOnly}
                        onChange={event =>
                          updateVideoBlock(block.key, {
                            description: event.target.value,
                          })
                        }
                      />
                    </label>
                  </>
                )}

                {/* Link block */}

                {block.block_type === 'link' && (
                  <>
                    <label>
                      Link URL
                      <input
                        type="url"
                        value={block.content.url}
                        disabled={isReadOnly}
                        placeholder="https://..."
                        onChange={event =>
                          updateLinkBlock(block.key, {
                            url: event.target.value,
                          })
                        }
                      />
                    </label>

                    <label>
                      Title (optional)
                      <input
                        value={block.content.title ?? ''}
                        disabled={isReadOnly}
                        onChange={event =>
                          updateLinkBlock(block.key, {
                            title: event.target.value,
                          })
                        }
                      />
                    </label>

                    <label>
                      Description (optional)
                      <textarea
                        rows={3}
                        value={block.content.description ?? ''}
                        disabled={isReadOnly}
                        onChange={event =>
                          updateLinkBlock(block.key, {
                            description: event.target.value,
                          })
                        }
                      />
                    </label>
                  </>
                )}
              </article>
            ))}

            <div className="resource-content-add-block">
              <strong>Add a block</strong>

              {(
                ['text', 'image', 'video', 'link'] as ResourceBlockType[]
              ).map(type => (
                <button
                  type="button"
                  key={type}
                  disabled={isReadOnly}
                  onClick={() => handleAddBlock(type)}
                >
                  + {type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          </section>

          {/* References */}

          <section
            id="resource-references"
            className="resource-content-card"
          >
            <div className="resource-content-section-heading">
              <div>
                <h2>References and Credits</h2>
                <p>Add sources or image credits for this resource.</p>
              </div>

              <button
                type="button"
                onClick={handleAddReference}
                disabled={isReadOnly}
              >
                + Add Reference
              </button>
            </div>

            {references.length === 0 && (
              <p className="resource-content-empty">
                No references added.
              </p>
            )}

            {references.map(reference => (
              <div
                className="resource-content-reference"
                key={reference.key}
              >
                <label>
                  Type
                  <select
                    value={reference.kind}
                    disabled={isReadOnly}
                    onChange={event =>
                      updateReference(reference.key, {
                        kind: event.target.value as ResourceReferenceKind,
                      })
                    }
                  >
                    <option value="source">Source</option>
                    <option value="image_credit">Image Credit</option>
                  </select>
                </label>

                <label>
                  Label
                  <input
                    value={reference.label}
                    disabled={isReadOnly}
                    placeholder="e.g. Environmental Protection Agency"
                    onChange={event =>
                      updateReference(reference.key, {
                        label: event.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  URL
                  <input
                    type="url"
                    value={reference.url}
                    disabled={isReadOnly}
                    placeholder="https://..."
                    onChange={event =>
                      updateReference(reference.key, {
                        url: event.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Attach to
                  <select
                    value={reference.content_block_key ?? ''}
                    disabled={isReadOnly}
                    onChange={event =>
                      updateReference(reference.key, {
                        content_block_key: event.target.value || null,
                      })
                    }
                  >
                    <option value="">Whole resource</option>

                    {blocks.map((block, index) => (
                      <option key={block.key} value={block.key}>
                        Block {index + 1} — {block.block_type}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  className="danger"
                  disabled={isReadOnly}
                  onClick={() => handleRemoveReference(reference.key)}
                >
                  Remove Reference
                </button>
              </div>
            ))}
          </section>
        </main>
      </div>

      {/* Footer */}

      <footer className="resource-content-footer">
        <button
          type="button"
          onClick={() =>
            navigate(
              `/admin/resources/${id}/edit?versionId=${versionId}`
            )
          }
        >
          Back to Resource Editor
        </button>

        {isDraft && (
          <button
            type="button"
            className="primary"
            onClick={() => void handleSave()}
            disabled={saving || !!uploadingKey}
          >
            {saving ? 'Saving...' : 'Save Content Draft'}
          </button>
        )}
      </footer>
    </div>
  )
}
