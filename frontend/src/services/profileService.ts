import { supabase } from '../lib/supabase'

export type Crop = { x: number; y: number; zoom: number }

export type ProfileFields = {
  display_name: string
  first_name?: string | null
  last_name?: string | null
  address: string
  birth_date: string | null
  avatar_crop?: Crop | null
  cover_crop?: Crop | null
  bio: string
}

export type ProfileDetails = ProfileFields & {
  avatar_path: string | null
  cover_path: string | null
}

export function profileNames(details: ProfileFields | null, fallback = '') {
  if (details?.first_name && details.last_name) {
    return { first: details.first_name, last: details.last_name }
  }
  const parts = (details?.display_name || fallback).trim().split(/\s+/)
  return { first: parts.pop() ?? '', last: parts.join(' ') }
}

export function isProfileComplete(fields: ProfileFields | null) {
  return !!fields?.display_name.trim() && !!fields.birth_date
}

export type PhotoKind = 'avatar' | 'cover'
export type PhotoChanges = Partial<Record<PhotoKind, File | null>>
const bucket = 'profile-media'

export async function readProfile(userId: string): Promise<ProfileDetails | null> {
  const { data, error } = await supabase.from('profile_details')
    .select('display_name, first_name, last_name, address, birth_date, bio, avatar_path, cover_path, avatar_crop, cover_crop')
    .eq('user_id', userId).maybeSingle<ProfileDetails>()
  if (error) throw error
  return data
}

export async function readPhoto(path: string) {
  const { data, error } = await supabase.storage.from(bucket).download(path)
  if (error) throw error
  return data
}

// Re-encode images to remove camera metadata and limit the dimensions sent to Storage.
async function preparePhoto(file: File, kind: PhotoKind) {
  const image = await createImageBitmap(file)
  try {
    const scale = Math.min(1, (kind === 'avatar' ? 1600 : 3200) / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Cannot process image')
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.88))
    if (!blob || blob.type !== 'image/webp' || blob.size > 5242880) throw new Error('Invalid image')
    return blob
  } finally {
    image.close()
  }
}

export function validPhoto(file: File) {
  return ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size > 0 && file.size <= 5242880
}

async function removePhotos(paths: string[]) {
  if (!paths.length) return
  try {
    await supabase.storage.from(bucket).remove(paths)
  } catch {
    // A cleanup failure must not roll back a successful save.
  }
}

export async function saveProfile(userId: string, fields: ProfileFields, previous: ProfileDetails | null, changes: PhotoChanges) {
  const next: ProfileDetails = {
    ...fields,
    avatar_path: previous?.avatar_path ?? null,
    cover_path: previous?.cover_path ?? null,
  }
  const uploaded: string[] = []
  const obsolete: string[] = []
  try {
    for (const kind of ['avatar', 'cover'] as const) {
      const file = changes[kind]
      if (file === undefined) continue
      const key = `${kind}_path` as const
      const old = next[key]
      if (old) obsolete.push(old)
      next[key] = null
      if (!file) continue
      if (!validPhoto(file)) throw new Error('Invalid photo')
      const blob = await preparePhoto(file, kind)
      const path = `${userId}/${kind}-${crypto.randomUUID()}.webp`
      const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType: 'image/webp' })
      if (error) throw error
      uploaded.push(path)
      next[key] = path
    }
    const { error } = await supabase.from('profile_details').upsert({ ...next, user_id: userId })
    if (error) throw error
  } catch (error) {
    await removePhotos(uploaded)
    throw error
  }
  await removePhotos(obsolete)
  return next
}
