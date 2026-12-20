# Thiết kế Frontend: Quét và đánh giá sản phẩm (phần người dùng)

> Ngày: 2026-12-20 · Trạng thái: chờ duyệt · Nhánh: `feature/product-scan-frontend`
>
> Use case: `docs/usecase-quet-danh-gia-san-pham.md` · API: `docs/superpowers/specs/2026-12-20-product-scan-backend-design.md` mục 6

## 1. Phạm vi

**Trong phạm vi:** trang quét `/scan`, trang kết quả `/scan/products/:id`, các luồng lỗi A1/A2/E1/E2 và rate limit, form yêu cầu bổ sung (A2), điểm vào từ sidebar sinh viên và trang chủ.

**Ngoài phạm vi:** trang lịch sử quét, trang admin, nhận diện ảnh sản phẩm bằng AI (tab hiển thị "Sắp ra mắt").

## 2. Quyết định đã chốt

| # | Quyết định |
|---|---|
| 1 | Giao diện tiếng Việt. Thông báo lỗi lấy theo `code` từ backend (bảng ở mục 5), không phụ thuộc chữ backend trả về. |
| 2 | `/scan` là trang công khai riêng với header gọn, dùng cho cả khách và người đã đăng nhập. |
| 3 | Mọi thao tác dữ liệu của chức năng quét đi qua backend bằng `api()`; FE không gọi Supabase trực tiếp cho các bảng này. |
| 4 | Barcode có 3 cách nhập: camera (chỉ khi thiết bị có camera), tải ảnh mã, nhập mã số. |

## 3. Route

| Route | Trang | Ghi chú |
|---|---|---|
| `/scan` | `ScanPage` | Công khai |
| `/scan/products/:id` | `ScanResultPage` | Công khai. Đọc kết quả từ `location.state` (sau khi quét); không có state (tải lại, mở link) → `GET /api/products/:id` |
| `/scanner` | `<Navigate to="/scan" replace />` | Thay trang thử nghiệm `Home.tsx` (xóa file) |

- `StudentLayout`: thêm mục "Quét sản phẩm" (`/scan`) vào `navigationItems`.
- `HomePage`: thêm nút "Quét sản phẩm" dẫn tới `/scan`.

## 4. Trang quét `/scan`

- **Header công khai (`PublicHeader`):** logo "🌱 Green Habit" (link `/`); bên phải là "Đăng nhập" (`/login`) khi chưa có session, hoặc "Về Dashboard" (`/dashboard`) khi đã đăng nhập.
- **Đánh thức backend:** khi trang mở, gọi `GET /api/health`; nếu chưa trả lời sau 3 giây thì hiện dòng "Đang khởi động máy chủ, vui lòng đợi…" cho đến khi trả lời. Lỗi health không chặn thao tác quét.
- **Tab phương thức:** "Barcode" (mặc định) và "Ảnh sản phẩm" (vô hiệu hóa, nhãn "Sắp ra mắt").
- **Tab con của Barcode:**
  - **Camera** (`barcode_camera`): `Html5Qrcode` với `formatsToSupport` EAN-13/EAN-8. Chỉ chấp nhận mã khi 2 lần đọc liên tiếp giống nhau. Phát hiện camera bằng `Html5Qrcode.getCameras()`; không có camera hoặc bị từ chối quyền (E2) → ẩn tab camera, chuyển sang "Tải ảnh mã", hiện ghi chú "Không truy cập được camera. Bạn có thể tải ảnh mã vạch hoặc nhập mã số." Dừng camera khi rời tab hoặc rời trang.
  - **Tải ảnh mã** (`barcode_image`): `<input type="file" accept="image/*">`, đọc bằng `Html5Qrcode.scanFile`. Không đọc được → A1 "Không đọc được mã vạch trong ảnh".
  - **Nhập mã số** (`barcode_manual`): ô `inputMode="numeric"`; chuẩn hóa và kiểm tra checksum trên trình duyệt; sai → A1 ngay, không gọi API.
- **Gửi:** `POST /api/scan/barcode { barcode, method }`. Trong lúc chờ: khóa thao tác, hiện "Đang tra cứu sản phẩm…". Thành công → `navigate('/scan/products/<id>', { state: { result } })`.

## 5. Lỗi (hiển thị trên trang quét, `ScanErrorPanel`)

| Code | Nội dung | Hành động |
|---|---|---|
| `INVALID_BARCODE` (A1) | "Mã barcode không hợp lệ hoặc không đọc được. Vui lòng quét lại hoặc nhập mã số." | Quét lại · Nhập mã số |
| `PRODUCT_NOT_FOUND` (A2) | "Chưa có dữ liệu đánh giá cho sản phẩm này." | Đã đăng nhập: `ProductRequestForm`. Khách: "Đăng nhập để gửi yêu cầu bổ sung" (`/login`) |
| `LOOKUP_UNAVAILABLE` (E1) | "Tạm thời không tra cứu được dữ liệu sản phẩm." | Thử lại |
| `RATE_LIMITED` | "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút." | — |
| khác / lỗi mạng | "Không kết nối được máy chủ. Vui lòng thử lại." | Thử lại |

**`ProductRequestForm`:** barcode (điền sẵn, chỉ đọc), tên sản phẩm (không bắt buộc, ≤ 200 ký tự), ghi chú (không bắt buộc, ≤ 1000 ký tự) → `POST /api/product-requests`. Thành công: "Đã gửi yêu cầu. Cảm ơn bạn!" · `DUPLICATE_REQUEST`: "Bạn đã gửi yêu cầu cho sản phẩm này rồi." · lỗi khác: thông báo chung.

## 6. Trang kết quả `/scan/products/:id`

- **Sản phẩm:** ảnh (nếu có), tên, thương hiệu, dung tích; nhãn "Dữ liệu chưa kiểm chứng" khi `verified = false`.
- **`GreenScoreBadge`:** vòng điểm (giá trị vẽ kẹp 0–100, số hiển thị là điểm gốc làm tròn), chữ hạng với màu theo hạng, nhãn "Độ tin cậy: Cao / Trung bình / Thấp".

  | Hạng | Màu |
  |---|---|
  | A+ | `#1E7B3C` |
  | A | `#3B9B4F` |
  | B | `#8DBE3F` |
  | C | `#F2C12E` |
  | D | `#F08C2E` |
  | E | `#E25A2B` |
  | F | `#C0392B` |

- **`ScoreBreakdown`:** dòng "Điểm nền" (giá trị + nguồn) và từng điều chỉnh: dấu `+`/`−` và giá trị, lý do, nút "Nguồn" mở/đóng dòng nguồn. Không có điều chỉnh → "Không có điều chỉnh".
- **Không đủ dữ liệu** (`greenScore = null`): khung "Chưa đủ dữ liệu để đánh giá" kèm `insufficientDataReason`.
- **Lưu lịch sử:** `saved = true` → "✓ Đã lưu vào lịch sử quét"; khách (`saved = false` và không có session) → "Đăng nhập để lưu lịch sử quét". Khi tải bằng `GET` (không có `saved`) → không hiện dòng này.
- **Nút:** "Quét sản phẩm khác" (`/scan`).
- **Lỗi tải:** 404 → "Không tìm thấy sản phẩm" + nút về `/scan`; lỗi khác → thông báo chung + Thử lại.

## 7. Cấu trúc code

```
frontend/src/
├── services/api.ts              (sửa) ném ApiError(status, code, message) — kế thừa Error, code cũ vẫn chạy
├── services/scanService.ts      kiểu dữ liệu theo API + scanBarcode, getProduct, createProductRequest, wakeBackend
├── lib/barcode.ts               normalizeBarcode, isValidEan (giống backend)
├── lib/greenScoreDisplay.ts     gradeColor, confidenceLabel, scanErrorMessage(code)
├── components/scan/             PublicHeader, ScanMethodTabs, CameraScanner, BarcodeImageUpload,
│                                ManualBarcodeInput, ScanErrorPanel, ProductRequestForm,
│                                GreenScoreBadge, ScoreBreakdown
├── pages/ScanPage.tsx, pages/ScanResultPage.tsx
└── styles/Scan.css              bảng màu sinh viên: #3B7D4F, #263E30, #F7F7F0, #E9F0E4, #788579, #DDE4D9
```

Bố cục ưu tiên điện thoại: một cột, rộng tối đa 640px, lề 16px.

## 8. Kiểm thử

- Thêm `vitest`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`; script `npm test`.
- Đơn vị: `barcode` (giống bộ test backend), `greenScoreDisplay`, `api()` (ném `ApiError` đúng status/code; body không phải JSON vẫn có thông báo).
- Component (mock `scanService` và `html5-qrcode`): nhập mã sai → A1 không gọi API; mã đúng → gọi `scanBarcode` với `barcode_manual` và chuyển trang; từng mã lỗi ở mục 5 hiện đúng nội dung/hành động; A2 khách vs đã đăng nhập; form yêu cầu xử lý 201 và 409; trang kết quả: có điểm, `greenScore = null`, `saved` true/false, tải bằng `GET` khi không có state, 404.
- Thủ công: chạy FE + BE, quét bằng nhập mã và tải ảnh trên máy tính; camera thật kiểm tra trên điện thoại.
