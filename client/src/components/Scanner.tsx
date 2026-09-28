import { Html5QrcodeScanner } from 'html5-qrcode'
import { useEffect, useRef } from 'react'

type Props = { onScan: (text: string) => void }

// Quét mã vạch / QR bằng camera
export default function Scanner({ onScan }: Props) {
  const onScanRef = useRef(onScan)
  useEffect(() => {
    onScanRef.current = onScan
  }, [onScan])

  useEffect(() => {
    const scanner = new Html5QrcodeScanner('scanner', { fps: 10, qrbox: 250 }, false)
    scanner.render((text) => onScanRef.current(text), () => {})
    return () => {
      scanner.clear().catch(() => {})
    }
  }, [])

  return <div id="scanner" className="mx-auto max-w-md" />
}
