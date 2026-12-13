
export type ResourceEditorialType = 'article' | 'guide' | 'update'

export type ResourceStatus = 'draft' | 'published' | 'superseded'

export type ResourceBlockType = 'text' | 'image' | 'video' | 'link'

export type ResourceReferenceKind = 'source' | 'image_credit'

export interface AdminResourceCategory {
  id: string
  name: string
  description: string | null
  is_active: boolean
  display_order: number
  created_at: string
  updated_at: string
}

export interface AdminResourceVersion {
  id: string
  resource_id: string
  category_id: string
  version_number: number
  title: string
  description: string
  editorial_type: ResourceEditorialType
  thumbnail_path: string | null
  status: ResourceStatus
  created_by: string | null
  updated_by: string | null
  published_by: string | null
  created_at: string
  updated_at: string
  published_at: string | null
}

export interface AdminResource {
  id: string
  current_published_version_id: string | null
  created_by: string | null
  created_at: string
  archived_at: string | null
  versions: AdminResourceVersion[]
}

export interface TextBlockContent {
  heading?: string
  body: string
}

export interface ImageBlockContent {
  image_path: string
  caption?: string
  alt_text?: string
}

export interface VideoBlockContent {
  url: string
  title?: string
  description?: string
}

export interface LinkBlockContent {
  url: string
  title?: string
  description?: string
}

export type ResourceBlockContent =
  | TextBlockContent
  | ImageBlockContent
  | VideoBlockContent
  | LinkBlockContent

export interface AdminResourceContentBlock {
  id: string
  version_id: string
  block_type: ResourceBlockType
  content: ResourceBlockContent
  display_order: number
  created_at: string
  updated_at: string
}

export interface AdminResourceReference {
  id: string
  version_id: string
  content_block_id: string | null
  kind: ResourceReferenceKind
  label: string
  url: string
  display_order: number
  created_at: string
}

export interface AdminResourceVersionDetail {
  version: AdminResourceVersion
  content_blocks: AdminResourceContentBlock[]
  references: AdminResourceReference[]
}

export interface CreateAdminResourceInput {
  title: string
  description: string
  category_id: string
  editorial_type: ResourceEditorialType
  thumbnail_path: string | null
}

export interface CreateAdminResourceResult {
  resource_id: string
  version_id: string
}

export interface SaveResourceContentBlockInput {
  block_type: ResourceBlockType
  content: ResourceBlockContent
  display_order: number
}

export interface SaveResourceReferenceInput {
  kind: ResourceReferenceKind
  label: string
  url: string
  display_order: number
  content_block_index: number | null
}

export interface SaveAdminResourceDraftInput {
  version_id: string
  title: string
  description: string
  category_id: string
  editorial_type: ResourceEditorialType
  thumbnail_path: string | null
  content_blocks: SaveResourceContentBlockInput[]
  references: SaveResourceReferenceInput[]
}

export interface SaveAdminResourceDraftResult {
  version_id: string
  content_block_ids: string[]
}
