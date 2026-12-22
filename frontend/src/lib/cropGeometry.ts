import type { Crop, PhotoKind } from '../services/profileService'

export function cropGeometry(kind: PhotoKind, aspect: number, crop: Crop) {
  const ratio = kind === 'avatar' ? 1 : 4
  const width = Math.max(1, aspect / ratio) * crop.zoom
  const height = Math.max(1, ratio / aspect) * crop.zoom
  return { width, height, left: (1 - width) * crop.x, top: (1 - height) * crop.y }
}
