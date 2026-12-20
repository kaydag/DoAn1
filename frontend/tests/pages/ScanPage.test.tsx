import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ApiError } from '../../src/services/api'
import type { OnBarcode } from '../../src/components/scan/types'
import { makeScanResult } from '../helpers'

const scanBarcode = vi.fn()
const wakeBackend = vi.fn()
let session: object | null = null

vi.mock('../../src/services/scanService', () => ({
  scanBarcode: (b: string, m: string) => scanBarcode(b, m),
  wakeBackend: () => wakeBackend(),
  createProductRequest: vi.fn(),
}))
vi.mock('../../src/contexts/AuthContext', () => ({
  useAuth: () => ({ session, loading: false }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}))
vi.mock('../../src/lib/supabase', () => ({ supabase: {} }))
vi.mock('html5-qrcode', () => ({ Html5Qrcode: class {}, Html5QrcodeSupportedFormats: {} }))
// Camera giả: nút giả lập đọc mã và giả lập không có camera
vi.mock('../../src/components/scan/CameraScanner', () => ({
  default: ({ onSubmit, onUnavailable, paused }: { onSubmit: OnBarcode; onUnavailable: () => void; paused?: boolean }) => (
    <div>
      <button onClick={() => !paused && onSubmit('4006381333931', 'barcode_camera')}>giả lập decode</button>
      <button onClick={onUnavailable}>giả lập không có camera</button>
    </div>
  ),
}))

const { default: ScanPage } = await import('../../src/pages/ScanPage')

function Where() {
  const loc = useLocation()
  return <p data-testid="where">{loc.pathname}|{(loc.state as { result?: { product: { id: string } } })?.result?.product.id}</p>
}

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/scan']}>
      <Routes>
        <Route path="/scan" element={<ScanPage />} />
        <Route path="/scan/products/:id" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  )

const openManual = () => userEvent.click(screen.getByRole('tab', { name: 'Nhập mã số' }))
const submitManual = async (code: string) => {
  await openManual()
  await userEvent.type(screen.getByLabelText('Mã số barcode'), code)
  await userEvent.click(screen.getByRole('button', { name: 'Tra cứu' }))
}

beforeEach(() => {
  session = null
  scanBarcode.mockReset()
  wakeBackend.mockReset()
  wakeBackend.mockResolvedValue(undefined)
})
afterEach(() => {
  vi.useRealTimers()
})

it('header: khách → "Đăng nhập"; có session → "Về Dashboard"', () => {
  const { unmount } = renderPage()
  expect(screen.getByRole('link', { name: 'Đăng nhập' })).toBeInTheDocument()
  unmount()
  session = {}
  renderPage()
  expect(screen.getByRole('link', { name: 'Về Dashboard' })).toBeInTheDocument()
})

it('tab "Ảnh sản phẩm" bị vô hiệu hóa, có "Sắp ra mắt"', () => {
  renderPage()
  expect(screen.getByRole('tab', { name: /Ảnh sản phẩm/ })).toBeDisabled()
  expect(screen.getByText('Sắp ra mắt')).toBeInTheDocument()
})

it('nhập mã đúng → scanBarcode rồi chuyển tới trang kết quả kèm state', async () => {
  scanBarcode.mockResolvedValue(makeScanResult())
  renderPage()
  await submitManual('4006381333931')
  expect(scanBarcode).toHaveBeenCalledWith('4006381333931', 'barcode_manual')
  expect(await screen.findByTestId('where')).toHaveTextContent('/scan/products/p1|p1')
})

it('đang gửi, camera đọc thêm lần nữa → chỉ gọi scanBarcode 1 lần', async () => {
  scanBarcode.mockReturnValue(new Promise(() => {}))
  renderPage()
  await userEvent.click(screen.getByRole('button', { name: 'giả lập decode' }))
  await userEvent.click(screen.getByRole('button', { name: 'giả lập decode' }))
  expect(scanBarcode).toHaveBeenCalledTimes(1)
  expect(screen.getByText('Đang tra cứu sản phẩm…')).toBeInTheDocument()
})

it('sau lỗi A2, camera vẫn quét tiếp được sản phẩm khác', async () => {
  scanBarcode
    .mockImplementationOnce(async () => {
      throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'x')
    })
    .mockResolvedValueOnce(makeScanResult())
  renderPage()
  await userEvent.click(screen.getByRole('button', { name: 'giả lập decode' }))
  expect(await screen.findByText('Chưa có dữ liệu đánh giá cho sản phẩm này.')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'giả lập decode' }))
  expect(scanBarcode).toHaveBeenCalledTimes(2)
  expect(await screen.findByTestId('where')).toHaveTextContent('/scan/products/p1')
})

it('ApiError PRODUCT_NOT_FOUND → panel A2', async () => {
  scanBarcode.mockImplementation(async () => {
    throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'x')
  })
  renderPage()
  await submitManual('4006381333931')
  expect(await screen.findByText('Chưa có dữ liệu đánh giá cho sản phẩm này.')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Đăng nhập để gửi yêu cầu bổ sung' })).toBeInTheDocument()
})

it('mất mạng (TypeError) → "Không kết nối được máy chủ…", Thử lại gửi lại', async () => {
  scanBarcode.mockImplementationOnce(async () => {
    throw new TypeError('fetch failed')
  }).mockResolvedValueOnce(makeScanResult())
  renderPage()
  await submitManual('4006381333931')
  expect(await screen.findByText('Không kết nối được máy chủ. Vui lòng thử lại.')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
  expect(scanBarcode).toHaveBeenCalledTimes(2)
  expect(scanBarcode).toHaveBeenLastCalledWith('4006381333931', 'barcode_manual')
})

it('camera không khả dụng → ẩn tab Camera, chọn "Tải ảnh mã", hiện ghi chú E2', async () => {
  renderPage()
  await userEvent.click(screen.getByRole('button', { name: 'giả lập không có camera' }))
  expect(screen.queryByRole('tab', { name: 'Camera' })).not.toBeInTheDocument()
  expect(screen.getByRole('tab', { name: 'Tải ảnh mã' })).toHaveAttribute('aria-selected', 'true')
  expect(screen.getByText(/Không truy cập được camera/)).toBeInTheDocument()
})

it('backend chưa trả lời sau 3 giây → "Đang khởi động máy chủ…"', () => {
  vi.useFakeTimers()
  wakeBackend.mockReturnValue(new Promise(() => {}))
  renderPage()
  expect(screen.queryByText(/Đang khởi động máy chủ/)).not.toBeInTheDocument()
  act(() => {
    vi.advanceTimersByTime(3000)
  })
  expect(screen.getByText('Đang khởi động máy chủ, vui lòng đợi…')).toBeInTheDocument()
})

it('/scanner chuyển hướng tới /scan', async () => {
  window.history.pushState({}, '', '/scanner')
  const { default: App } = await import('../../src/App')
  render(<App />)
  expect(await screen.findByRole('heading', { name: 'Quét & đánh giá sản phẩm' })).toBeInTheDocument()
  expect(window.location.pathname).toBe('/scan')
})
