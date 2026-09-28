# DoAn1

| Phần | Công nghệ |
| --- | --- |
| Frontend | React + Vite + TypeScript, Tailwind CSS, React Router |
| Backend | Node.js + Express.js + TypeScript |
| Database / Auth / Storage | Supabase |
| Quét mã | html5-qrcode |
| Linter | ESLint |
| Deploy | Vercel (client) + Render (server) |

## Cấu trúc

```
DoAn1/
├── client/   # React + Vite
└── server/   # Express API
```

## Chạy local

1. Tạo project trên [Supabase](https://supabase.com), lấy **Project URL**, **anon key** và **service role key** (Project Settings → API).
2. Tạo bucket Storage tên `uploads` (bật Public nếu muốn lấy URL công khai).
3. Tạo file môi trường:
   ```bash
   cp client/.env.example client/.env
   cp server/.env.example server/.env
   ```
   rồi điền các giá trị Supabase.
4. Chạy:
   ```bash
   cd server && npm install && npm run dev   # http://localhost:4000
   cd client && npm install && npm run dev   # http://localhost:5173
   ```
   Khi dev, client gọi `/api/...` sẽ được Vite proxy sang server.

## Scripts

| Lệnh | client | server |
| --- | --- | --- |
| `npm run dev` | Chạy Vite dev server | Chạy API với tsx watch |
| `npm run build` | Build ra `dist/` | Biên dịch TS ra `dist/` |
| `npm run lint` | ESLint | ESLint |

## API

| Method | Path | Mô tả |
| --- | --- | --- |
| GET | `/api/health` | Kiểm tra server |
| GET | `/api/me` | Thông tin user (cần token) |
| POST | `/api/upload` | Upload file (field `file`) lên Supabase Storage (cần token) |

## Deploy

- **Vercel (client)**: Root Directory = `client`, Framework = Vite. Env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL` = URL server trên Render.
- **Render (server)**: dùng `render.yaml` (Blueprint) hoặc tạo Web Service với Root Directory = `server`, Build = `npm install --include=dev && npm run build`, Start = `npm start`. Env: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET`, `CORS_ORIGIN` = URL Vercel.
