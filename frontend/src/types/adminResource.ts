
export type ResourceFormat = 'article' | 'video' | 'external_link'

export type ResourceEditorialType = 'article' | 'guide' | 'update'

export type ResourceVersionStatus = 'draft' | 'published' | 'superseded'

export type ResourceReferenceKind = 'source' | 'image_credit'

export type AdminResourceCategory = {
  id: string
  name: string
  is_active: boolean
  display_order: number
  created_by: string
  created_at: string
  updated_at: string
}

export type AdminResource = {
  id: string
  current_published_version_id: string | null
  created_by: string
  created_at: string
  archived_at: string | null
  versions: AdminResourceVersion[]
}

export type AdminResourceVersion = {
  id: string
  resource_id: string
  category_id: string
  version_number: number
  title: string
  description: string
  format: ResourceFormat
  editorial_type: ResourceEditorialType
  thumbnail_path: string | null
  video_url: string | null
  external_url: string | null
  status: ResourceVersionStatus
  created_by: string
  updated_by: string | null
  published_by: string | null
  created_at: string
  updated_at: string
  published_at: string | null
}

export type AdminResourceSection = {
  id: string
  version_id: string
  heading: string
  body: string
  image_path: string | null
  display_order: number
}

export type AdminResourceReference = {
  id: string
  version_id: string
  section_id: string | null
  kind: ResourceReferenceKind
  label: string
  url: string
  display_order: number
  created_at: string
}

export type AdminResourceVersionDetail = {
  version: AdminResourceVersion
  sections: AdminResourceSection[]
  references: AdminResourceReference[]
}

// Payloads sent to admin_save_resource_draft()

export type ResourceSectionInput = {
  heading: string
  body: string
  image_path?: string | null
  display_order: number
}

export type ResourceReferenceInput = {
  kind: ResourceReferenceKind
  label: string
  url: string
  display_order: number

  // Zero-based index into the sections array.
  // Null means the reference belongs at the bottom of the article.
  section_index: number | null
}

export type CreateAdminResourceInput = {
  title: string
  description: string
  category_id: string
  format: ResourceFormat
  editorial_type: ResourceEditorialType
  thumbnail_path?: string | null
  video_url?: string | null
  external_url?: string | null
}

export type SaveAdminResourceDraftInput = {
  version_id: string
  title: string
  description: string
  category_id: string
  format: ResourceFormat
  editorial_type: ResourceEditorialType
  thumbnail_path?: string | null
  video_url?: string | null
  external_url?: string | null
  sections: ResourceSectionInput[]
  references: ResourceReferenceInput[]
}

export type SaveAdminResourceCategoryInput = {
  category_id: string | null
  name: string
  display_order: number
  is_active: boolean
}

export type CreateAdminResourceResult = {
  resource_id: string
  version_id: string
}

export type SaveAdminResourceDraftResult = {
  version_id: string
  section_ids: string[]
}