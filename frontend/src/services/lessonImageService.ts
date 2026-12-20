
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
 * Upload an image for a lesson.
 * Returns the Storage path to save in lesson_content_blocks.content.
 */
export async function uploadLessonImage(
  lessonId: string,
  file: File
): Promise<string> {
  if (!lessonId) {
    throw new Error('Lesson ID is required.')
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

  const path = `lessons/${lessonId}/${createKey()}-${safeName}`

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
 * Convert a stored lesson image path into a public URL.
 * Also supports existing external image URLs.
 */
export function getLessonStorageImageUrl(
  path: string | null | undefined
): string | null {
  if (!path) return null

  if (/^https?:\/\//i.test(path)) {
    return path
  }

  const { data } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(path)

  return data.publicUrl
}
