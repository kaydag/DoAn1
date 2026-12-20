import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SCAN_ERROR_MESSAGES } from '../../../src/lib/greenScoreDisplay'
import { ApiError } from '../../../src/services/api'

const createProductRequest = vi.fn()
vi.mock('../../../src/services/scanService', () => ({
  createProductRequest: (input: unknown) => createProductRequest(input),
}))
vi.mock('../../../src/lib/supabase', () => ({ supabase: {} }))

const { default: ScanErrorPanel } = await import('../../../src/components/scan/ScanErrorPanel')
const { default: ProductRequestForm } = await import('../../../src/components/scan/ProductRequestForm')

const BARCODE = '4006381333931'
const panel = (props: Partial<Parameters<typeof ScanErrorPanel>[0]> = {}) =>
  render(
    <MemoryRouter>
      <ScanErrorPanel kind="invalid" barcode={BARCODE} isLoggedIn={false} onRetry={vi.fn()} onManual={vi.fn()} {...props} />
    </MemoryRouter>,
  )

beforeEach(() => {
  createProductRequest.mockReset()
})

describe('ScanErrorPanel', () => {
  it.each(['invalid', 'unavailable', 'rate_limited', 'network'] as const)('%s → đúng thông báo', (kind) => {
    panel({ kind })
    expect(screen.getByText(SCAN_ERROR_MESSAGES[kind])).toBeInTheDocument()
  })

  it('invalid → nút Quét lại và Nhập mã số', async () => {
    const onRetry = vi.fn()
    const onManual = vi.fn()
    panel({ kind: 'invalid', onRetry, onManual })
    await userEvent.click(screen.getByRole('button', { name: 'Quét lại' }))
    await userEvent.click(screen.getByRole('button', { name: 'Nhập mã số' }))
    expect(onRetry).toHaveBeenCalled()
    expect(onManual).toHaveBeenCalled()
  })

  it.each(['unavailable', 'network'] as const)('%s → nút Thử lại', async (kind) => {
    const onRetry = vi.fn()
    panel({ kind, onRetry })
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
    expect(onRetry).toHaveBeenCalled()
  })

  it('not_found + khách → link đăng nhập', () => {
    panel({ kind: 'not_found' })
    expect(screen.getByText(SCAN_ERROR_MESSAGES.not_found)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Đăng nhập để gửi yêu cầu bổ sung' })).toHaveAttribute('href', '/login')
  })

  it('not_found + đăng nhập → form với barcode chỉ đọc', () => {
    panel({ kind: 'not_found', isLoggedIn: true })
    const input = screen.getByLabelText('Barcode')
    expect(input).toHaveValue(BARCODE)
    expect(input).toHaveAttribute('readonly')
  })
})

describe('ProductRequestForm', () => {
  it('gửi thành công → cảm ơn, gửi đúng dữ liệu', async () => {
    createProductRequest.mockResolvedValue(undefined)
    render(<ProductRequestForm barcode={BARCODE} />)
    await userEvent.type(screen.getByLabelText('Tên sản phẩm (không bắt buộc)'), 'Nước suối')
    await userEvent.click(screen.getByRole('button', { name: 'Gửi yêu cầu' }))
    expect(await screen.findByText('Đã gửi yêu cầu. Cảm ơn bạn!')).toBeInTheDocument()
    expect(createProductRequest).toHaveBeenCalledWith({ barcode: BARCODE, productName: 'Nước suối', note: undefined })
  })

  it('409 → "Bạn đã gửi yêu cầu cho sản phẩm này rồi."', async () => {
    createProductRequest.mockImplementation(async () => { throw new ApiError(409, 'DUPLICATE_REQUEST', 'x') })
    render(<ProductRequestForm barcode={BARCODE} />)
    await userEvent.click(screen.getByRole('button', { name: 'Gửi yêu cầu' }))
    expect(await screen.findByText('Bạn đã gửi yêu cầu cho sản phẩm này rồi.')).toBeInTheDocument()
  })

  it('lỗi khác → thông báo chung', async () => {
    createProductRequest.mockImplementation(async () => { throw new TypeError('fetch failed') })
    render(<ProductRequestForm barcode={BARCODE} />)
    await userEvent.click(screen.getByRole('button', { name: 'Gửi yêu cầu' }))
    expect(await screen.findByText('Không gửi được yêu cầu. Vui lòng thử lại.')).toBeInTheDocument()
  })

  it('giới hạn độ dài 200 / 1000', () => {
    render(<ProductRequestForm barcode={BARCODE} />)
    expect(screen.getByLabelText('Tên sản phẩm (không bắt buộc)')).toHaveAttribute('maxlength', '200')
    expect(screen.getByLabelText('Ghi chú (không bắt buộc)')).toHaveAttribute('maxlength', '1000')
  })
})
