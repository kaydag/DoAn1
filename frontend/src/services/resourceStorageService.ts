
import { supabase } from '../lib/supabase'

const BUCKET_NAME = 'resource-images'
const MAX_IMAGE_SIZE = 5 * 1024 * 1024

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]

function createKey() {
  return crypto.randomUUID()
}

/**
 * Upload an image to Supabase Storage.
 * Returns the Storage path to save in resource_content_blocks.
 */
export async function uploadResourceImage(
  resourceId: string,
  file: File
): Promise<string> {
  if (!resourceId) {
    throw new Error('Resource ID is required.')
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Please select a JPEG, PNG, WebP or GIF image.')
  }

  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error('Image must be 5 MB or smaller.')
  }

  const safeName = file.name
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '-')

  const path = `content/${resourceId}/${createKey()}-${safeName}`

  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    })

  if (error) {
    throw new Error(error.message)
  }

  return path
}

/**
 * Convert a stored image path into a public URL.
 */
export function getResourceStorageImageUrl(
  path: string | null | undefined
): string | null {
  if (!path) return null

  const { data } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(path)

  return data.publicUrl
}
