import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// html5-qrcode giả: ghi lại lời gọi, cho test tự phát sự kiện decode
const qr = vi.hoisted(() => ({
  cameras: [] as Array<{ id: string }>,
  camerasError: null as Error | null,
  scanFileResult: '' as string | Error,
  onDecode: null as ((text: string) => void) | null,
  start: (() => {}) as (...args: unknown[]) => void,
  stop: (() => {}) as () => void,
}))

vi.mock('html5-qrcode', () => {
  class Html5Qrcode {
    static getCameras() {
      return qr.camerasError ? Promise.reject(qr.camerasError) : Promise.resolve(qr.cameras)
    }
    async start(camera: unknown, config: unknown, onSuccess: (text: string) => void) {
      qr.start(camera, config)
      qr.onDecode = onSuccess
    }
    async stop() {
      qr.stop()
    }
    async scanFile() {
      if (qr.scanFileResult instanceof Error) throw qr.scanFileResult
      return qr.scanFileResult
    }
    clear() {}
  }
  return { Html5Qrcode, Html5QrcodeSupportedFormats: { EAN_13: 9, EAN_8: 10 } }
})

const { default: ManualBarcodeInput } = await import('../../../src/components/scan/ManualBarcodeInput')
const { default: BarcodeImageUpload } = await import('../../../src/components/scan/BarcodeImageUpload')
const { default: CameraScanner } = await import('../../../src/components/scan/CameraScanner')

const VALID = '4006381333931'

beforeEach(() => {
  qr.cameras = [{ id: 'cam1' }]
  qr.camerasError = null
  qr.scanFileResult = VALID
  qr.onDecode = null
  qr.start = vi.fn()
  qr.stop = vi.fn()
})

describe('ManualBarcodeInput', () => {
  it('mã sai checksum → thông báo A1, không gọi onSubmit', async () => {
    const onSubmit = vi.fn()
    render(<ManualBarcodeInput onSubmit={onSubmit} />)
    await userEvent.type(screen.getByLabelText('Mã số barcode'), '4006381333932')
    await userEvent.click(screen.getByRole('button', { name: 'Tra cứu' }))
    expect(screen.getByText(/Mã barcode không hợp lệ/)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('mã có khoảng trắng và gạch nối → gửi mã đã chuẩn hóa', async () => {
    const onSubmit = vi.fn()
    render(<ManualBarcodeInput onSubmit={onSubmit} />)
    await userEvent.type(screen.getByLabelText('Mã số barcode'), ' 4006 381-333931 ')
    await userEvent.click(screen.getByRole('button', { name: 'Tra cứu' }))
    expect(onSubmit).toHaveBeenCalledWith(VALID, 'barcode_manual')
  })

  it('disabled → nút bị khóa', () => {
    render(<ManualBarcodeInput onSubmit={vi.fn()} disabled />)
    expect(screen.getByRole('button', { name: 'Tra cứu' })).toBeDisabled()
  })
})

describe('BarcodeImageUpload', () => {
  const upload = async () =>
    userEvent.upload(screen.getByLabelText('Chọn ảnh mã vạch'), new File(['x'], 'ma.jpg', { type: 'image/jpeg' }))

  it('đọc được mã hợp lệ → onSubmit(code, "barcode_image")', async () => {
    const onSubmit = vi.fn()
    render(<BarcodeImageUpload onSubmit={onSubmit} />)
    await upload()
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(VALID, 'barcode_image'))
  })

  it('không đọc được → thông báo', async () => {
    qr.scanFileResult = new Error('no code')
    render(<BarcodeImageUpload onSubmit={vi.fn()} />)
    await upload()
    expect(await screen.findByText(/Không đọc được mã vạch trong ảnh/)).toBeInTheDocument()
  })

  it('đọc được nhưng sai checksum → thông báo A1', async () => {
    qr.scanFileResult = '4006381333932'
    const onSubmit = vi.fn()
    render(<BarcodeImageUpload onSubmit={onSubmit} />)
    await upload()
    expect(await screen.findByText(/Mã barcode không hợp lệ/)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

describe('CameraScanner', () => {
  it('không có camera → onUnavailable', async () => {
    qr.cameras = []
    const onUnavailable = vi.fn()
    render(<CameraScanner onSubmit={vi.fn()} onUnavailable={onUnavailable} />)
    await waitFor(() => expect(onUnavailable).toHaveBeenCalled())
  })

  it('bị từ chối quyền → onUnavailable', async () => {
    qr.camerasError = new Error('NotAllowedError')
    const onUnavailable = vi.fn()
    render(<CameraScanner onSubmit={vi.fn()} onUnavailable={onUnavailable} />)
    await waitFor(() => expect(onUnavailable).toHaveBeenCalled())
  })

  it('một lần decode → chưa gửi; hai lần liên tiếp cùng mã → gửi một lần', async () => {
    const onSubmit = vi.fn()
    render(<CameraScanner onSubmit={onSubmit} onUnavailable={vi.fn()} />)
    await waitFor(() => expect(qr.onDecode).not.toBeNull())
    act(() => qr.onDecode!(VALID))
    expect(onSubmit).not.toHaveBeenCalled()
    act(() => qr.onDecode!(VALID))
    act(() => qr.onDecode!(VALID))
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith(VALID, 'barcode_camera')
  })

  it('hai mã khác nhau → chưa gửi', async () => {
    const onSubmit = vi.fn()
    render(<CameraScanner onSubmit={onSubmit} onUnavailable={vi.fn()} />)
    await waitFor(() => expect(qr.onDecode).not.toBeNull())
    act(() => qr.onDecode!(VALID))
    act(() => qr.onDecode!('96385074'))
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('paused → không gửi', async () => {
    const onSubmit = vi.fn()
    render(<CameraScanner onSubmit={onSubmit} onUnavailable={vi.fn()} paused />)
    await waitFor(() => expect(qr.onDecode).not.toBeNull())
    act(() => qr.onDecode!(VALID))
    act(() => qr.onDecode!(VALID))
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('unmount → dừng camera', async () => {
    const { unmount } = render(<CameraScanner onSubmit={vi.fn()} onUnavailable={vi.fn()} />)
    await waitFor(() => expect(qr.start).toHaveBeenCalled())
    unmount()
    await waitFor(() => expect(qr.stop).toHaveBeenCalled())
  })
})
