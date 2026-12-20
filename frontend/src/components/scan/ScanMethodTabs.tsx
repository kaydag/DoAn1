export type BarcodeInput = 'camera' | 'upload' | 'manual'

const INPUT_LABELS: Record<BarcodeInput, string> = {
  camera: 'Camera',
  upload: 'Tải ảnh mã',
  manual: 'Nhập mã số',
}

// Phương thức quét: Barcode (đang dùng) và Ảnh sản phẩm (chưa hỗ trợ)
export function ScanMethodTabs() {
  return (
    <div className="scan-tabs" role="tablist" aria-label="Phương thức quét">
      <button type="button" role="tab" className="scan-tab" aria-selected="true">Barcode</button>
      <button type="button" role="tab" className="scan-tab" aria-selected="false" disabled>
        Ảnh sản phẩm <small>Sắp ra mắt</small>
      </button>
    </div>
  )
}

type Props = { value: BarcodeInput; onChange: (v: BarcodeInput) => void; cameraAvailable: boolean }

// Cách nhập barcode; ẩn Camera khi thiết bị không có hoặc không cho phép camera
export function BarcodeInputTabs({ value, onChange, cameraAvailable }: Props) {
  const inputs: BarcodeInput[] = cameraAvailable ? ['camera', 'upload', 'manual'] : ['upload', 'manual']
  return (
    <div className="scan-tabs" role="tablist" aria-label="Cách nhập barcode">
      {inputs.map((input) => (
        <button
          key={input}
          type="button"
          role="tab"
          className="scan-tab"
          aria-selected={value === input}
          onClick={() => onChange(input)}
        >
          {INPUT_LABELS[input]}
        </button>
      ))}
    </div>
  )
}
