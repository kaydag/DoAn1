# AGENTS.md

Hướng dẫn cho AI coding agent (Codex, Claude Code…) và thành viên mới khi làm việc trên repo này.

## Tổng quan

Green Habit — web app học về môi trường và tiêu dùng xanh. Monorepo:

- `frontend/` — React 19 + Vite + TypeScript + Tailwind. Phần lớn chức năng gọi Supabase trực tiếp qua `src/services/*`.
- `backend/` — Express 5 + TypeScript (ESM, `NodeNext`). Dùng Supabase bằng service role.
- `docs/` — thiết kế, use case, spec và kế hoạch triển khai.

## Lệnh

Chạy trong thư mục tương ứng (`frontend/` hoặc `backend/`):

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy dev server (backend: cổng 4000; frontend: 5173, proxy `/api` sang backend) |
| `npm test` | Chạy test (backend: vitest) |
| `npm run lint` | ESLint |
| `npm run build` | Build TypeScript |
| `npm run check:off <barcode>` | (backend) So điểm Open Food Facts với điểm tự tính — gọi mạng thật |

Trước khi commit: `npm test && npm run lint && npm run build` trong `backend/` phải pass.

## Quy ước backend

- Cấu trúc theo lớp: `routes/` (khai báo route, middleware, schema zod) → `controllers/` (đọc request, gọi service, trả JSON) → `services/` (nghiệp vụ). Controller không chứa logic nghiệp vụ.
- Import nội bộ dùng đuôi `.js` (vd `import { x } from './barcode.js'`).
- Lỗi: ném `AppError(status, code, message)` từ `src/errors.ts`. Response lỗi luôn có dạng `{ "error": "<thông báo tiếng Việt>", "code": "<MÃ>" }`. Thông báo cho người dùng viết bằng tiếng Việt.
- Kiểm tra request bằng `validate({ body, query, params })` (zod). Query đã parse nằm ở `res.locals.query` (Express 5 không cho gán `req.query`).
- Auth: `requireAuth`, `optionalAuth` (khách vẫn đi tiếp), `requireAdmin` (đặt sau `requireAuth`, kiểm tra `profiles.role = 'admin'`).
- Test đặt trong `backend/tests/` (không đặt trong `src/`). `npm test` không được gọi Supabase hay Open Food Facts thật: mock `src/config/supabase.js` hoặc truyền repo giả qua `createScanService(deps)`.

## Chức năng quét và đánh giá sản phẩm

Tài liệu: `docs/usecase-quet-danh-gia-san-pham.md` (use case), `docs/superpowers/specs/2026-12-20-product-scan-backend-design.md` (spec), `docs/superpowers/plans/2026-12-20-product-scan-backend.md` (kế hoạch).

- Frontend **không** truy cập trực tiếp các bảng `products`, `product_scans`, `product_requests`, `category_baselines`; mọi thao tác đi qua API backend (`/api/scan/*`, `/api/scans/me`, `/api/products/:id`, `/api/product-requests`, `/api/admin/*`). Các bảng này bật RLS và không có policy.
- Ranh giới module: `services/barcode.ts` và `services/greenScore/*` là **hàm thuần** (không gọi DB/mạng). Repo trong `services/repos/` chỉ truy vấn Supabase. `services/scanService.ts` là nơi duy nhất ghép các bước.
- Chỉ số xanh: **mọi hằng số phải có nguồn** (URL + commit SHA, hoặc ghi rõ "Lựa chọn của nhóm (v1.0)"). Đổi công thức → tăng `METHOD_VERSION` trong `services/greenScore/index.ts` và cập nhật spec mục 5. Sau khi đổi, chạy `tests/services/greenScore/offReference.test.ts` để đảm bảo vẫn khớp điểm OFF.
- Thay đổi schema: thêm file migration mới trong `backend/supabase/migrations/` (đánh số tăng dần), không sửa migration đã chạy.
- Dữ liệu seed sản phẩm: barcode và thông tin phải kiểm tra trên bao bì thật, không bịa.
- Quét ảnh: interface `services/vision/VisionProvider.ts`; hiện chưa có provider nên `POST /api/scan/image` trả 501.
