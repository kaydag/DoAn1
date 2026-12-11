
import { supabase } from '../lib/supabase'

import type {
  AdminResource,
  AdminResourceCategory,
  AdminResourceSection,
  AdminResourceReference,
  AdminResourceVersion,
  AdminResourceVersionDetail,
  CreateAdminResourceInput,
  SaveAdminResourceCategoryInput,
  SaveAdminResourceDraftInput,
  CreateAdminResourceResult,
  SaveAdminResourceDraftResult,
} from '../types/adminResource'

// ---------------------------------------------
// Helpers
// ---------------------------------------------

function throwIfError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message)
  }
}

// ---------------------------------------------
// Categories
// ---------------------------------------------

export async function getAdminResourceCategories():
  Promise<AdminResourceCategory[]> {
  const { data, error } = await supabase
    .from('resource_categories')
    .select('*')
    .order('display_order', { ascending: true })

  throwIfError(error)

  return (data ?? []) as AdminResourceCategory[]
}

export async function saveAdminResourceCategory(
  input: SaveAdminResourceCategoryInput
): Promise<string> {
  const { data, error } = await supabase.rpc(
    'admin_save_resource_category',
    {
      p_category_id: input.category_id,
      p_name: input.name,
      p_display_order: input.display_order,
      p_is_active: input.is_active,
    }
  )

  throwIfError(error)

  return data as string
}

// ---------------------------------------------
// Resource list and version history
// ---------------------------------------------

export async function getAdminResources(): Promise<AdminResource[]> {
  const [
    { data: resources, error: resourcesError },
    { data: versions, error: versionsError },
  ] = await Promise.all([
    supabase
      .from('resources')
      .select('*')
      .order('created_at', { ascending: false }),

    supabase
      .from('resource_versions')
      .select('*')
      .order('version_number', { ascending: false }),
  ])

  throwIfError(resourcesError)
  throwIfError(versionsError)

  const typedVersions = (versions ?? []) as AdminResourceVersion[]

  return ((resources ?? []) as Omit<AdminResource, 'versions'>[])
    .map(resource => ({
      ...resource,
      versions: typedVersions.filter(
        version => version.resource_id === resource.id
      ),
    }))
}

// ---------------------------------------------
// Resource version detail
// ---------------------------------------------

export async function getAdminResourceVersion(
  versionId: string
): Promise<AdminResourceVersionDetail> {
  const { data: version, error: versionError } = await supabase
    .from('resource_versions')
    .select('*')
    .eq('id', versionId)
    .single()

  throwIfError(versionError)

  const [
    { data: sections, error: sectionsError },
    { data: references, error: referencesError },
  ] = await Promise.all([
    supabase
      .from('resource_sections')
      .select('*')
      .eq('version_id', versionId)
      .order('display_order', { ascending: true }),

    supabase
      .from('resource_references')
      .select('*')
      .eq('version_id', versionId)
      .order('display_order', { ascending: true }),
  ])

  throwIfError(sectionsError)
  throwIfError(referencesError)

  return {
    version: version as AdminResourceVersion,
    sections: (sections ?? []) as AdminResourceSection[],
    references: (references ?? []) as AdminResourceReference[],
  }
}

// ---------------------------------------------
// Create resource
// ---------------------------------------------

export async function createAdminResource(
  input: CreateAdminResourceInput
): Promise<CreateAdminResourceResult> {
  const { data, error } = await supabase.rpc(
    'admin_create_resource',
    {
      p_title: input.title,
      p_description: input.description,
      p_category_id: input.category_id,
      p_format: input.format,
      p_editorial_type: input.editorial_type,
      p_thumbnail_path: input.thumbnail_path ?? null,
      p_video_url: input.video_url ?? null,
      p_external_url: input.external_url ?? null,
    }
  )

  throwIfError(error)

  return data as CreateAdminResourceResult
}

// ---------------------------------------------
// Create a draft from a selected version
// ---------------------------------------------

export async function createAdminResourceDraft(
  sourceVersionId: string
): Promise<string> {
  const { data, error } = await supabase.rpc(
    'admin_create_resource_draft',
    {
      p_source_version_id: sourceVersionId,
    }
  )

  throwIfError(error)

  return data as string
}

// ---------------------------------------------
// Save draft
// ---------------------------------------------

export async function saveAdminResourceDraft(
  input: SaveAdminResourceDraftInput
): Promise<SaveAdminResourceDraftResult> {
  const { data, error } = await supabase.rpc(
    'admin_save_resource_draft',
    {
      p_version_id: input.version_id,
      p_title: input.title,
      p_description: input.description,
      p_category_id: input.category_id,
      p_format: input.format,
      p_editorial_type: input.editorial_type,
      p_thumbnail_path: input.thumbnail_path ?? null,
      p_video_url: input.video_url ?? null,
      p_external_url: input.external_url ?? null,
      p_sections: input.sections,
      p_references: input.references,
    }
  )

  throwIfError(error)

  return data as SaveAdminResourceDraftResult
}

// ---------------------------------------------
// Publish draft
// ---------------------------------------------

export async function publishAdminResource(
  versionId: string
): Promise<string> {
  const { data, error } = await supabase.rpc(
    'admin_publish_resource',
    {
      p_version_id: versionId,
    }
  )

  throwIfError(error)

  return data as string
}

// ---------------------------------------------
// Delete draft
// ---------------------------------------------

export async function deleteAdminResourceDraft(
  versionId: string
): Promise<void> {
  const { error } = await supabase.rpc(
    'admin_delete_resource_draft',
    {
      p_version_id: versionId,
    }
  )

  throwIfError(error)
}

// ---------------------------------------------
// Archive resource identity
// ---------------------------------------------

export async function archiveAdminResource(
  resourceId: string
): Promise<void> {
  const { error } = await supabase.rpc(
    'admin_archive_resource',
    {
      p_resource_id: resourceId,
    }
  )

  throwIfError(error)
}
