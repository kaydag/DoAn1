# Deploy Green Habit lên Vercel

Repo là monorepo, nên tạo hai Vercel Project cùng trỏ tới repo Git này. Mỗi project dùng thư mục gốc, biến môi trường và domain riêng.

## Frontend

- Root Directory `frontend`
- Framework preset `Vite`
- Build command `npm run build`
- Output directory `dist`
- Install command `npm install`

Thêm các biến môi trường cho Production, Preview và Development nếu cần.

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<supabase-anon-key>
VITE_API_URL=https://<backend-project>.vercel.app
```

`VITE_API_URL` là origin backend, không thêm `/api` ở cuối. Frontend ghép `/api` vào các request. `frontend/vercel.json` đã cấu hình fallback về `index.html` cho React Router.

## Backend

- Root Directory `backend`
- Framework preset `Express.js` nếu Vercel nhận diện, nếu không chọn `Other`
- Build command `npm run build`
- Output directory để mặc định
- Install command `npm install`

Vercel nhận diện `backend/src/server.ts` làm Express entry point. File này gọi `app.listen`, định dạng được Vercel hỗ trợ cho Express Functions. API hiện có prefix `/api`, health check là `/api/health`.

Thêm biến môi trường backend. Giữ `SUPABASE_SERVICE_ROLE_KEY` ở project backend, không đặt biến này ở frontend.

```env
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<supabase-service-role-key>
SUPABASE_BUCKET=uploads
OFF_USER_AGENT=GreenHabit/1.0 (<email-lien-he-cua-nhom>)
CORS_ORIGIN=https://<frontend-project>.vercel.app
TRUST_PROXY=1
```

Nếu có nhiều frontend domain cần cho phép, ngăn cách các origin trong `CORS_ORIGIN` bằng dấu phẩy. Sau khi thêm domain frontend, redeploy backend để nhận biến mới.

## Thứ tự triển khai

1. Tạo project backend trước, root `backend`, thêm biến môi trường rồi deploy.
2. Mở `https://<backend-domain>/api/health` và kiểm tra JSON có `status` là `ok`.
3. Tạo project frontend, root `frontend`, điền `VITE_API_URL` bằng backend origin rồi deploy.
4. Quay lại backend, đặt `CORS_ORIGIN` bằng domain frontend production rồi redeploy backend.
5. Trong Supabase Auth URL Configuration, đặt Site URL là frontend production domain. Thêm domain production và preview cần dùng vào Redirect URLs.
6. Kiểm tra đăng nhập, đăng ký OTP, quên mật khẩu và một request API như quét barcode.

Các giá trị bắt đầu bằng `VITE_` được nhúng vào bundle frontend trong lúc build. Chỉ đặt URL Supabase và anon key ở frontend. Service role key và các secret khác chỉ đặt trong Environment Variables của project backend.
