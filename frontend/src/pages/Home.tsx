import { lazy, Suspense, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'

// Tải thư viện quét mã chỉ khi cần để giảm dung lượng bundle ban đầu
const Scanner = lazy(() => import('../components/Scanner'))

export default function Home() {
  const { session } = useAuth()
  const [scanning, setScanning] = useState(false)
  const [result, setResult] = useState<string | null>(null)

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="flex items-center justify-between bg-white px-6 py-4 shadow">
        <h1 className="text-xl font-bold">DoAn1</h1>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-600">{session?.user.email}</span>
          <button onClick={() => supabase.auth.signOut()} className="text-red-600">
            Đăng xuất
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 p-6">
        <button
          onClick={() => setScanning((s) => !s)}
          className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          {scanning ? 'Dừng quét' : 'Quét mã vạch / QR'}
        </button>
        {scanning && (
          <Suspense fallback={<p className="text-gray-500">Đang mở camera...</p>}>
            <Scanner
              onScan={(text) => {
                setResult(text)
                setScanning(false)
              }}
            />
          </Suspense>
        )}
        {result && (
          <p className="rounded bg-white p-4 shadow">
            Kết quả: <span className="font-mono">{result}</span>
          </p>
        )}
      </main>
    </div>
  )
}
