
import { supabase } from '../lib/supabase'

// ======================================================
// TYPES
// ======================================================

export type ResourceCategory = {
  id: string
  name: string
}

export type ResourceType = string

export type Resource = {
  id: string
  versionId: string
  title: string
  description: string
  categoryId: string
  category: string
  type: ResourceType
  thumbnailPath: string | null
  imageUrl: string | null
  publishedAt: string
}

export type ResourcePageData = {
  resources: Resource[]
}

export type TextBlockContent = {
  heading?: string
  body: string
}

export type ImageBlockContent = {
  image_path: string
  caption?: string
  alt_text?: string
}

export type VideoBlockContent = {
  url: string
  title?: string
  description?: string
}

export type LinkBlockContent = {
  url: string
  title?: string
  description?: string
}

export type ResourceContentBlock =
  | {
      id: string
      block_type: 'text'
      content: TextBlockContent
      display_order: number
    }
  | {
      id: string
      block_type: 'image'
      content: ImageBlockContent
      display_order: number
    }
  | {
      id: string
      block_type: 'video'
      content: VideoBlockContent
      display_order: number
    }
  | {
      id: string
      block_type: 'link'
      content: LinkBlockContent
      display_order: number
    }

export type ResourceReference = {
  id: string
  content_block_id: string | null
  kind: string
  label: string
  url: string | null
  display_order: number
}

export type ResourceReaderData = {
  versionId: string
  resourceId: string
  versionNumber: number
  title: string
  description: string | null
  type: string
  thumbnailPath: string | null
  publishedAt: string | null
  blocks: ResourceContentBlock[]
  references: ResourceReference[]
}

export type ResourceReadSession = {
  sessionId: string
  versionId: string
}

// ======================================================
// HELPERS
// ======================================================

function throwIfError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message)
  }
}

export function getResourceImageUrl(
  path: string | null | undefined
): string | null {
  if (!path) return null

  const { data } = supabase.storage
    .from('resource-images')
    .getPublicUrl(path)

  return data.publicUrl
}

// ======================================================
// STUDENT RESOURCE LIBRARY
// ======================================================

export async function getResourceCategories(): Promise<ResourceCategory[]> {
  const { data, error } = await supabase
    .from('resource_categories')
    .select('id, name')
    .eq('is_active', true)
    .order('display_order')

  throwIfError(error)

  return data ?? []
}

export async function getResources(): Promise<ResourcePageData> {
  // RLS limits students to resources they can currently access.
  const { data: resourceRows, error: resourceError } = await supabase
    .from('resources')
    .select('id, current_published_version_id')
    .is('archived_at', null)
    .not('current_published_version_id', 'is', null)

  throwIfError(resourceError)

  const resources = resourceRows ?? []

  if (resources.length === 0) {
    return { resources: [] }
  }

  const versionIds = resources
    .map(resource => resource.current_published_version_id)
    .filter((id): id is string => Boolean(id))

  const { data: versions, error: versionError } = await supabase
    .from('resource_versions')
    .select(`
      id,
      resource_id,
      category_id,
      title,
      description,
      editorial_type,
      thumbnail_path,
      published_at,
      status
    `)
    .in('id', versionIds)
    .eq('status', 'published')

  throwIfError(versionError)

  const versionRows = versions ?? []

  if (versionRows.length === 0) {
    return { resources: [] }
  }

  const categoryIds = [
    ...new Set(versionRows.map(version => version.category_id)),
  ]

  const { data: categories, error: categoryError } = await supabase
    .from('resource_categories')
    .select('id, name')
    .in('id', categoryIds)
    .eq('is_active', true)

  throwIfError(categoryError)

  const categoryMap = new Map(
    (categories ?? []).map(category => [category.id, category.name])
  )

  const resourceMap = new Map(
    resources.map(resource => [
      resource.id,
      resource.current_published_version_id,
    ])
  )

  const result: Resource[] = versionRows
    .filter(version =>
      resourceMap.get(version.resource_id) === version.id &&
      categoryMap.has(version.category_id)
    )
    .map(version => ({
      id: version.resource_id,
      versionId: version.id,
      title: version.title,
      description: version.description ?? '',
      categoryId: version.category_id,
      category: categoryMap.get(version.category_id)!,
      type: version.editorial_type,
      thumbnailPath: version.thumbnail_path,
      imageUrl: getResourceImageUrl(version.thumbnail_path),
      publishedAt: version.published_at ?? '',
    }))
    .sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() -
        new Date(a.publishedAt).getTime()
    )

  return { resources: result }
}

// ======================================================
// RESOURCE READER
// ======================================================

export async function getResourceReaderData(
  versionId: string
): Promise<ResourceReaderData> {
  const { data: version, error: versionError } = await supabase
    .from('resource_versions')
    .select(`
      id,
      resource_id,
      version_number,
      title,
      description,
      editorial_type,
      thumbnail_path,
      published_at
    `)
    .eq('id', versionId)
    .single()

  throwIfError(versionError)

  if (!version) {
  throw new Error('Resource version not found or unavailable.')
  }

  const { data: blocks, error: blocksError } = await supabase
    .from('resource_content_blocks')
    .select('id, block_type, content, display_order')
    .eq('version_id', versionId)
    .order('display_order')

  throwIfError(blocksError)

  const { data: references, error: referencesError } = await supabase
    .from('resource_references')
    .select(`
      id,
      content_block_id,
      kind,
      label,
      url,
      display_order
    `)
    .eq('version_id', versionId)
    .order('display_order')

  throwIfError(referencesError)

  return {
    versionId: version.id,
    resourceId: version.resource_id,
    versionNumber: version.version_number,
    title: version.title,
    description: version.description,
    type: version.editorial_type,
    thumbnailPath: version.thumbnail_path,
    publishedAt: version.published_at,
    blocks: (blocks ?? []) as ResourceContentBlock[],
    references: references ?? [],
  }
}

// ======================================================
// READING SESSION
// ======================================================

export async function startReading(
  resourceId: string
): Promise<ResourceReadSession> {
  const { data, error } = await supabase.rpc(
    'start_resource_read_session',
    { p_resource_id: resourceId }
  )

  throwIfError(error)

  if (!data) {
    throw new Error('Unable to start reading session.')
  }

  const sessionId = data as string

  // The RPC determines which published version this visit uses.
  const readerData = await getResourceReaderDataForSession(sessionId)

  return {
    sessionId,
    versionId: readerData.versionId,
  }
}

async function getResourceReaderDataForSession(
  sessionId: string
): Promise<ResourceReaderData> {
  const { data: versionId, error } = await supabase.rpc(
    'resume_resource_read_session',
    { p_session_id: sessionId }
  )

  throwIfError(error)

  if (!versionId) {
    throw new Error('Unable to retrieve the resource version.')
  }

  return getResourceReaderData(versionId as string)
}

export async function completeReading(
  sessionId: string
): Promise<void> {
  const { error } = await supabase.rpc(
    'complete_resource_read_session',
    { p_session_id: sessionId }
  )

  throwIfError(error)
}
