import type { VisionProvider } from './VisionProvider.js'

// Chọn provider theo biến môi trường VISION_PROVIDER. Đợt 1 chưa có provider nào → null (quét ảnh trả 501)
export function getVisionProvider(): VisionProvider | null {
  return null
}
