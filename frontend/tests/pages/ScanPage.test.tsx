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
}))
vi.mock('../../src/contexts/AuthProvider', () => ({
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

const openManual = () => userEvent.click(screen.getByRole('tab', { name: 'Enter number' }))
const submitManual = async (code: string) => {
  await openManual()
  await userEvent.type(screen.getByLabelText('Barcode number'), code)
  await userEvent.click(screen.getByRole('button', { name: 'Look up' }))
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

it('header: khách → "Sign in"; có session → "Back to dashboard"', () => {
  const { unmount } = renderPage()
  expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument()
  unmount()
  session = {}
  renderPage()
  expect(screen.getByRole('link', { name: 'Back to dashboard' })).toBeInTheDocument()
})

it('tab "Product photo" bị vô hiệu hóa, có "Coming soon"', () => {
  renderPage()
  expect(screen.getByRole('tab', { name: /Product photo/ })).toBeDisabled()
  expect(screen.getByText('Coming soon')).toBeInTheDocument()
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
  expect(screen.getByText('Looking up product…')).toBeInTheDocument()
})

it('sau lỗi A2, camera vẫn quét tiếp được sản phẩm khác', async () => {
  scanBarcode
    .mockImplementationOnce(async () => {
      throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'x')
    })
    .mockResolvedValueOnce(makeScanResult())
  renderPage()
  await userEvent.click(screen.getByRole('button', { name: 'giả lập decode' }))
  expect(await screen.findByText('No rating data is available for this product yet.')).toBeInTheDocument()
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
  expect(await screen.findByText('No rating data is available for this product yet.')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Sign in to request product information' })).toBeInTheDocument()
})

it('mất mạng (TypeError) → "Không kết nối được máy chủ…", Try again gửi lại', async () => {
  scanBarcode.mockImplementationOnce(async () => {
    throw new TypeError('fetch failed')
  }).mockResolvedValueOnce(makeScanResult())
  renderPage()
  await submitManual('4006381333931')
  expect(await screen.findByText('Could not connect to the server. Please try again.')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(scanBarcode).toHaveBeenCalledTimes(2)
  expect(scanBarcode).toHaveBeenLastCalledWith('4006381333931', 'barcode_manual')
})

it('camera không khả dụng → ẩn tab Camera, chọn "Upload image", hiện ghi chú E2', async () => {
  renderPage()
  await userEvent.click(screen.getByRole('button', { name: 'giả lập không có camera' }))
  expect(screen.queryByRole('tab', { name: 'Camera' })).not.toBeInTheDocument()
  expect(screen.getByRole('tab', { name: 'Upload image' })).toHaveAttribute('aria-selected', 'true')
  expect(screen.getByText(/Camera unavailable/)).toBeInTheDocument()
})

it('backend chưa trả lời sau 3 giây → "Starting the server…"', () => {
  vi.useFakeTimers()
  wakeBackend.mockReturnValue(new Promise(() => {}))
  renderPage()
  expect(screen.queryByText(/Starting the server/)).not.toBeInTheDocument()
  act(() => {
    vi.advanceTimersByTime(3000)
  })
  expect(screen.getByText('Starting the server, please wait…')).toBeInTheDocument()
})

it('/scanner chuyển hướng tới /scan', async () => {
  window.history.pushState({}, '', '/scanner')
  const { default: App } = await import('../../src/App')
  render(<App />)
  expect(await screen.findByRole('heading', { name: 'Product scanner' })).toBeInTheDocument()
  expect(window.location.pathname).toBe('/scan')
})
