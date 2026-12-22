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

  it('invalid → nút Scan again và Enter number', async () => {
    const onRetry = vi.fn()
    const onManual = vi.fn()
    panel({ kind: 'invalid', onRetry, onManual })
    await userEvent.click(screen.getByRole('button', { name: 'Scan again' }))
    await userEvent.click(screen.getByRole('button', { name: 'Enter number' }))
    expect(onRetry).toHaveBeenCalled()
    expect(onManual).toHaveBeenCalled()
  })

  it.each(['unavailable', 'network'] as const)('%s → nút Try again', async (kind) => {
    const onRetry = vi.fn()
    panel({ kind, onRetry })
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalled()
  })

  it('not_found + khách → link đăng nhập', () => {
    panel({ kind: 'not_found' })
    expect(screen.getByText(SCAN_ERROR_MESSAGES.not_found)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sign in to request product information' })).toHaveAttribute('href', '/login')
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
    await userEvent.type(screen.getByLabelText('Product name (optional)'), 'Nước suối')
    await userEvent.click(screen.getByRole('button', { name: 'Send request' }))
    expect(await screen.findByText('Request sent. Thank you!')).toBeInTheDocument()
    expect(createProductRequest).toHaveBeenCalledWith({ barcode: BARCODE, productName: 'Nước suối', note: undefined })
  })

  it('409 → "You already submitted a request for this product."', async () => {
    createProductRequest.mockImplementation(async () => { throw new ApiError(409, 'DUPLICATE_REQUEST', 'x') })
    render(<ProductRequestForm barcode={BARCODE} />)
    await userEvent.click(screen.getByRole('button', { name: 'Send request' }))
    expect(await screen.findByText('You already submitted a request for this product.')).toBeInTheDocument()
  })

  it('lỗi khác → thông báo chung', async () => {
    createProductRequest.mockImplementation(async () => { throw new TypeError('fetch failed') })
    render(<ProductRequestForm barcode={BARCODE} />)
    await userEvent.click(screen.getByRole('button', { name: 'Send request' }))
    expect(await screen.findByText('Could not send your request. Please try again.')).toBeInTheDocument()
  })

  it('giới hạn độ dài 200 / 1000', () => {
    render(<ProductRequestForm barcode={BARCODE} />)
    expect(screen.getByLabelText('Product name (optional)')).toHaveAttribute('maxlength', '200')
    expect(screen.getByLabelText('Notes (optional)')).toHaveAttribute('maxlength', '1000')
  })
})
