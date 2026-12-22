// Interface nhận diện ảnh sản phẩm bằng AI (spec mục 7). Provider thật được thêm ở đợt sau.
export interface VisionResult {
  isProduct: boolean
  visibleText: string[]
  brand: string | null
  name: string | null
  size: string | null
  packagingVisible: string[]
  labelsVisible: string[]
  confidence: number
}

export interface VisionProvider {
  readonly name: string
  analyze(image: Buffer, mimeType: string): Promise<VisionResult>
}
