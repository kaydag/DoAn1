import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { ApiError } from '../../src/services/api'
import type { ScanResult } from '../../src/services/scanService'
import { makeGreenScore, makeScanProduct, makeScanResult } from '../helpers'

const getProduct = vi.fn()
let session: object | null = null

vi.mock('../../src/services/scanService', () => ({ getProduct: (id: string) => getProduct(id) }))
vi.mock('../../src/contexts/AuthContext', () => ({ useAuth: () => ({ session, loading: false }) }))
vi.mock('../../src/lib/supabase', () => ({ supabase: {} }))

const { default: ScanResultPage } = await import('../../src/pages/ScanResultPage')

function renderPage(result?: ScanResult) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/scan/products/p1', state: result ? { result } : undefined }]}>
      <Routes>
        <Route path="/scan/products/:id" element={<ScanResultPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  getProduct.mockReset()
  session = null
})

it('có state → không gọi getProduct, hiện tên, hạng, độ tin cậy', () => {
  renderPage(makeScanResult())
  expect(getProduct).not.toHaveBeenCalled()
  expect(screen.getByRole('heading', { name: 'Sữa tươi' })).toBeInTheDocument()
  expect(screen.getByTestId('grade')).toHaveTextContent('B')
  expect(screen.getByText('Confidence: Medium')).toBeInTheDocument()
})

it('màu hạng theo gradeColor', () => {
  renderPage(makeScanResult())
  expect(screen.getByTestId('grade')).toHaveStyle({ backgroundColor: '#8DBE3F' })
})

it('điều chỉnh hiện dấu và lý do; bấm "Source" mới hiện nguồn', async () => {
  renderPage(makeScanResult())
  expect(screen.getByText('−2')).toBeInTheDocument()
  expect(screen.getByText('Packaging: glass')).toBeInTheDocument()
  expect(screen.queryByText('OFF fr_packaging_materials.csv')).not.toBeInTheDocument()
  await userEvent.click(screen.getAllByRole('button', { name: 'Source' })[1])
  expect(screen.getByText('OFF fr_packaging_materials.csv')).toBeInTheDocument()
})

it('không có điều chỉnh → "No adjustments"', () => {
  renderPage(makeScanResult({ greenScore: makeGreenScore({ adjustments: [] }) }))
  expect(screen.getByText('No adjustments')).toBeInTheDocument()
})

it('greenScore null → "Not enough data to calculate a score" + lý do', () => {
  renderPage(makeScanResult({ greenScore: null, insufficientDataReason: 'Product category unknown' }))
  expect(screen.getByText('Not enough data to calculate a score')).toBeInTheDocument()
  expect(screen.getByText('Product category unknown')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Sữa tươi' })).toBeInTheDocument()
})

it('verified false → nhãn "Unverified data"', () => {
  renderPage(makeScanResult({ product: makeScanProduct({ verified: false }) }))
  expect(screen.getByText('Unverified data')).toBeInTheDocument()
})

it('saved true → "✓ Saved to scan history"', () => {
  session = {}
  renderPage(makeScanResult({ saved: true }))
  expect(screen.getByText('✓ Saved to scan history')).toBeInTheDocument()
})

it('saved false + khách → link "Sign in to save your scan history"', () => {
  renderPage(makeScanResult({ saved: false }))
  expect(screen.getByRole('link', { name: 'Sign in to save your scan history' })).toHaveAttribute('href', '/login')
})

it('không có state → gọi getProduct(id), không hiện dòng lưu lịch sử', async () => {
  getProduct.mockResolvedValue({ product: makeScanProduct(), greenScore: makeGreenScore(), insufficientDataReason: null })
  renderPage()
  expect(await screen.findByRole('heading', { name: 'Sữa tươi' })).toBeInTheDocument()
  expect(getProduct).toHaveBeenCalledWith('p1')
  expect(screen.queryByText(/scan history/)).not.toBeInTheDocument()
})

it('getProduct 404 → "Product not found" + link /scan', async () => {
  getProduct.mockRejectedValue(new ApiError(404, 'PRODUCT_NOT_FOUND', 'x'))
  renderPage()
  expect(await screen.findByText('Product not found')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Scan another product' })).toHaveAttribute('href', '/scan')
})

it('getProduct lỗi khác → thông báo chung + Try again', async () => {
  getProduct.mockRejectedValueOnce(new TypeError('fetch failed')).mockResolvedValueOnce({
    product: makeScanProduct(), greenScore: null, insufficientDataReason: null,
  })
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Try again' }))
  expect(await screen.findByRole('heading', { name: 'Sữa tươi' })).toBeInTheDocument()
})

it('điểm 112 → hiển thị 112, vòng vẽ 100', () => {
  renderPage(makeScanResult({ greenScore: makeGreenScore({ score: 112, grade: 'A+' }) }))
  expect(screen.getByTestId('score')).toHaveTextContent('112')
  expect(screen.getByTestId('score-ring')).toHaveAttribute('data-percent', '100')
})
