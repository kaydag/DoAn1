import { useState, type FormEvent } from 'react'
import { ApiError } from '../../services/api'
import { createProductRequest } from '../../services/scanService'

type Status = 'idle' | 'sending' | 'sent' | 'duplicate' | 'error'

// Luồng A2: người dùng đã đăng nhập gửi yêu cầu bổ sung dữ liệu sản phẩm
export default function ProductRequestForm({ barcode }: { barcode: string }) {
  const [productName, setProductName] = useState('')
  const [note, setNote] = useState('')
  const [status, setStatus] = useState<Status>('idle')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setStatus('sending')
    try {
      await createProductRequest({
        barcode,
        productName: productName.trim() || undefined,
        note: note.trim() || undefined,
      })
      setStatus('sent')
    } catch (err) {
      setStatus(err instanceof ApiError && err.code === 'DUPLICATE_REQUEST' ? 'duplicate' : 'error')
    }
  }

  if (status === 'sent') return <p className="scan-notice">Request sent. Thank you!</p>
  if (status === 'duplicate') return <p className="scan-notice">You already submitted a request for this product.</p>

  return (
    <form className="scan-request" onSubmit={handleSubmit}>
      <p className="scan-strong">Request product information</p>
      <label className="scan-field">
        Barcode
        <input className="scan-input" value={barcode} readOnly />
      </label>
      <label className="scan-field">
        Product name (optional)
        <input
          className="scan-input"
          maxLength={200}
          value={productName}
          onChange={(e) => setProductName(e.target.value)}
        />
      </label>
      <label className="scan-field">
        Notes (optional)
        <textarea className="scan-input" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      {status === 'error' && <p className="scan-input-error" role="alert">Could not send your request. Please try again.</p>}
      <button type="submit" className="scan-button" disabled={status === 'sending'}>Send request</button>
    </form>
  )
}
