# Product Scan Frontend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trang quét `/scan` và trang kết quả `/scan/products/:id` (tiếng Việt, công khai) gọi API backend chức năng quét.

**Architecture:** Hàm thuần trong `src/lib/` (barcode, hiển thị điểm, thông báo lỗi); `src/services/scanService.ts` bọc `api()`; component nhỏ trong `src/components/scan/`; hai trang ghép component. `api()` ném `ApiError` có `status` + `code` để UI chọn luồng A1/A2/E1.

**Tech Stack:** React 19, React Router 7, Vite, TypeScript, html5-qrcode, vitest + Testing Library + jsdom.

**Spec:** `docs/superpowers/specs/2026-12-20-product-scan-frontend-design.md` (API: `docs/superpowers/specs/2026-12-20-product-scan-backend-design.md` mục 6)

## Global Constraints

- Mọi lệnh chạy trong `frontend/`. Test đặt trong `frontend/tests/` (ngoài `src/` để `tsc -b` không kiểm tra file test).
- Chữ hiển thị tiếng Việt; thông báo lỗi chọn theo `code` (spec mục 5), không hiển thị chữ backend trả về.
- FE không gọi Supabase cho chức năng quét; chỉ dùng `useAuth()` để biết có session hay không.
- `method` gửi backend: `barcode_camera` | `barcode_image` | `barcode_manual`.
- Màu hạng: A+ `#1E7B3C`, A `#3B9B4F`, B `#8DBE3F`, C `#F2C12E`, D `#F08C2E`, E `#E25A2B`, F `#C0392B`.
- Bảng màu: `#3B7D4F`, `#263E30`, `#F7F7F0`, `#E9F0E4`, `#788579`, `#DDE4D9`. Một cột, `max-width: 640px`, lề 16px.
- Trước mỗi commit: `npm test && npm run lint && npm run build` pass.
- Commit message kết thúc bằng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Rời trang `/scan` khi camera đang bật** → camera phải dừng (không giữ đèn camera). Test ở Task 4 (unmount gọi `stop`).
2. **Camera đọc liên tục trong lúc đang gửi request** → chỉ một lần gọi `scanBarcode`. Test ở Task 5.
3. **Mở thẳng `/scan/products/:id` (link chia sẻ, tải lại) khi là khách** → tải bằng `GET`, không hiện dòng lưu lịch sử. Test ở Task 3.
4. **Backend trả HTML/không phải JSON (Render 502, đang khởi động)** → `ApiError` với thông báo chung, panel lỗi hiện "Không kết nối được máy chủ". Test ở Task 2.
5. **Nhập mã có khoảng trắng/gạch nối** (`"893 4673 …"`) → được chấp nhận, gửi mã đã chuẩn hóa. Test ở Task 4.

---

## File Structure

```
frontend/
├── vitest.config.ts                      (mới) jsdom + react plugin
├── tests/setup.ts                        (mới) @testing-library/jest-dom
├── tests/…                               test theo tên file
└── src/
    ├── services/api.ts                   (sửa) ApiError
    ├── services/scanService.ts           (mới)
    ├── lib/barcode.ts, lib/greenScoreDisplay.ts
    ├── components/scan/*.tsx
    ├── pages/ScanPage.tsx, pages/ScanResultPage.tsx
    ├── styles/Scan.css
    ├── App.tsx                           (sửa) route
    ├── components/student/StudentLayout.tsx (sửa) mục sidebar
    ├── pages/HomePage.tsx                (sửa) nút "Quét sản phẩm"
    └── pages/Home.tsx                    (xóa)
```

---

### Task 1: Nền test, barcode, hiển thị điểm

**Files:** Modify `frontend/package.json` · Create `frontend/vitest.config.ts`, `frontend/tests/setup.ts`, `frontend/src/lib/barcode.ts`, `frontend/src/lib/greenScoreDisplay.ts` · Test `frontend/tests/lib/barcode.test.ts`, `frontend/tests/lib/greenScoreDisplay.test.ts`

**Interfaces — Produces:**
- `normalizeBarcode(input: string): string`, `isValidEan(code: string): boolean` — giống hệt `backend/src/services/barcode.ts`.
- `type Grade = 'A+'|'A'|'B'|'C'|'D'|'E'|'F'`, `gradeColor(grade: Grade): string` (màu ở Global Constraints).
- `confidenceLabel(c: 'high'|'medium'|'low'): string` → `'Cao' | 'Trung bình' | 'Thấp'`.
- `clampScore(score: number): number` → kẹp [0,100].
- `type ScanErrorKind = 'invalid' | 'not_found' | 'unavailable' | 'rate_limited' | 'network'`; `scanErrorKind(code: string | undefined): ScanErrorKind` (`INVALID_BARCODE`→invalid, `PRODUCT_NOT_FOUND`→not_found, `LOOKUP_UNAVAILABLE`→unavailable, `RATE_LIMITED`→rate_limited, còn lại→network); `SCAN_ERROR_MESSAGES: Record<ScanErrorKind, string>` = đúng câu ở spec mục 5.

- [ ] **Step 1:** `npm i -D vitest @testing-library/react @testing-library/user-event @testing-library/jest-dom jsdom`; script `"test": "vitest run"`. `vitest.config.ts`: plugin react, `environment: 'jsdom'`, `include: ['tests/**/*.test.{ts,tsx}']`, `setupFiles: ['tests/setup.ts']`, `globals: false`. Thêm `tests` vào eslint (đã khớp `**/*.{ts,tsx}`).
- [ ] **Step 2: Test thất bại** — chép bộ test barcode của backend (`backend/tests/services/barcode.test.ts`) và:

```ts
expect(gradeColor('A+')).toBe('#1E7B3C'); expect(gradeColor('F')).toBe('#C0392B')
expect(confidenceLabel('medium')).toBe('Trung bình')
expect(clampScore(112)).toBe(100); expect(clampScore(-8)).toBe(0); expect(clampScore(55.5)).toBe(55.5)
expect(scanErrorKind('PRODUCT_NOT_FOUND')).toBe('not_found'); expect(scanErrorKind(undefined)).toBe('network')
expect(SCAN_ERROR_MESSAGES.invalid).toBe('Mã barcode không hợp lệ hoặc không đọc được. Vui lòng quét lại hoặc nhập mã số.')
```

- [ ] **Step 3:** `npm test` → FAIL (module chưa có). **Step 4:** cài đặt. **Step 5:** `npm test && npm run lint && npm run build` → PASS.
- [ ] **Step 6: Commit** `test(frontend): add vitest setup, barcode and score display helpers`

---

### Task 2: `ApiError` và `scanService`

**Files:** Modify `frontend/src/services/api.ts` · Create `frontend/src/services/scanService.ts` · Test `frontend/tests/services/api.test.ts`

**Interfaces — Produces:**
- `class ApiError extends Error { status: number; code?: string }` (export từ `api.ts`). `api()` khi `!res.ok`: đọc JSON nếu được → `new ApiError(res.status, body.code, body.error ?? res.statusText)`; không đọc được JSON → `new ApiError(res.status, undefined, res.statusText || 'Lỗi kết nối')`. Lỗi `fetch` (mạng) giữ nguyên `TypeError`.
- Kiểu trong `scanService.ts` khớp backend spec 6.1: `ScanProduct`, `Adjustment { key; value; reason; source }`, `GreenScore { score; grade: Grade; baseline: { value; source }; adjustments; confidence; methodVersion }`, `ProductView { product: ScanProduct; greenScore: GreenScore | null; insufficientDataReason: string | null }`, `ScanResult = ProductView & { saved: boolean }`, `ScanMethod = 'barcode_camera'|'barcode_image'|'barcode_manual'`.
- `scanBarcode(barcode: string, method: ScanMethod): Promise<ScanResult>` → `POST /scan/barcode`.
- `getProduct(id: string): Promise<ProductView>` → `GET /products/:id`.
- `createProductRequest(input: { barcode: string; productName?: string; note?: string }): Promise<void>` → `POST /product-requests`.
- `wakeBackend(): Promise<void>` → `GET /health`.

- [ ] **Step 1: Test thất bại** (`vi.stubGlobal('fetch', …)`, mock `../../src/lib/supabase` trả `getSession` không session):

```ts
it('lỗi JSON → ApiError status/code/message', …)          // 404 {error:'x', code:'PRODUCT_NOT_FOUND'} → status 404, code 'PRODUCT_NOT_FOUND', instanceof Error
it('body không phải JSON (HTML 502) → ApiError code undefined', …)   // Review Focus #4
it('thành công → trả JSON', …)
it('có session → gửi Authorization Bearer', …)
it('scanBarcode gửi POST /api/scan/barcode với {barcode, method}', …)
```

- [ ] **Step 2:** FAIL. **Step 3:** cài đặt. **Step 4:** PASS + lint + build.
- [ ] **Step 5: Commit** `feat(frontend): add ApiError and scan API client`

---

### Task 3: Trang kết quả

**Files:** Create `src/components/scan/GreenScoreBadge.tsx`, `src/components/scan/ScoreBreakdown.tsx`, `src/pages/ScanResultPage.tsx`, `src/styles/Scan.css` · Modify `src/App.tsx` (thêm route công khai `/scan/products/:id`) · Test `tests/pages/ScanResultPage.test.tsx`

**Interfaces:**
- Consumes: `getProduct`, kiểu `ScanResult`/`ProductView` (Task 2); `gradeColor`, `confidenceLabel`, `clampScore` (Task 1); `useAuth()` từ `src/contexts/AuthContext`.
- Produces: `ScanResultPage` đọc `useLocation().state?.result as ScanResult | undefined`; route `/scan/products/:id`. `GreenScoreBadge({ greenScore }: { greenScore: GreenScore })`, `ScoreBreakdown({ greenScore }: { greenScore: GreenScore })`.

Nội dung và chữ theo spec mục 6. Vòng điểm: SVG `circle` với `stroke-dasharray` theo `clampScore(score)`; số giữa vòng là `Math.round(score)`.

- [ ] **Step 1: Test thất bại** (render trong `MemoryRouter` + `Routes`, mock `scanService` và `AuthContext`):

```ts
it('có state → không gọi getProduct, hiện tên, hạng, độ tin cậy', …)   // 'B', 'Độ tin cậy: Trung bình'
it('màu hạng theo gradeColor', …)
it('điều chỉnh hiện dấu và lý do; bấm "Nguồn" mới hiện nguồn', …)     // '−2', 'Bao bì: thủy tinh'
it('greenScore null → "Chưa đủ dữ liệu để đánh giá" + lý do', …)
it('verified false → nhãn "Dữ liệu chưa kiểm chứng"', …)
it('saved true → "✓ Đã lưu vào lịch sử quét"', …)
it('saved false + khách → link "Đăng nhập để lưu lịch sử quét"', …)
it('không có state → gọi getProduct(id), không hiện dòng lưu lịch sử', …)   // Review Focus #3
it('getProduct 404 → "Không tìm thấy sản phẩm" + link /scan', …)
it('điểm 112 → hiển thị 112, vòng vẽ 100', …)
```

- [ ] **Step 2:** FAIL. **Step 3:** cài đặt. **Step 4:** PASS + lint + build.
- [ ] **Step 5: Commit** `feat(frontend): add scan result page`

---

### Task 4: Các cách nhập barcode, panel lỗi, form yêu cầu

**Files:** Create `src/components/scan/ManualBarcodeInput.tsx`, `BarcodeImageUpload.tsx`, `CameraScanner.tsx`, `ScanErrorPanel.tsx`, `ProductRequestForm.tsx` · Test `tests/components/scan/*.test.tsx`

**Interfaces:**
- `type OnBarcode = (barcode: string, method: ScanMethod) => void`
- `ManualBarcodeInput({ onSubmit, disabled }: { onSubmit: OnBarcode; disabled?: boolean })` — chuẩn hóa + `isValidEan`; sai → hiện `SCAN_ERROR_MESSAGES.invalid` ngay, không gọi `onSubmit`.
- `BarcodeImageUpload({ onSubmit, disabled })` — `new Html5Qrcode('scan-file-reader')` (div ẩn) + `scanFile(file, false)`; lỗi → "Không đọc được mã vạch trong ảnh. Hãy thử ảnh rõ hơn hoặc nhập mã số."; đọc được nhưng sai checksum → `SCAN_ERROR_MESSAGES.invalid`.
- `CameraScanner({ onSubmit, onUnavailable, paused }: { onSubmit: OnBarcode; onUnavailable: () => void; paused?: boolean })` — `Html5Qrcode.getCameras()`; rỗng/lỗi → `onUnavailable()`. `start({ facingMode: 'environment' }, { fps: 10, qrbox: 250 }, onDecode)`, `formatsToSupport: [EAN_13, EAN_8]`. Chỉ gọi `onSubmit` khi 2 lần decode liên tiếp cùng mã hợp lệ và `!paused`. Unmount → `stop()` (bắt lỗi).
- `ScanErrorPanel({ kind, barcode, isLoggedIn, onRetry, onManual }: { kind: ScanErrorKind; barcode: string | null; isLoggedIn: boolean; onRetry: () => void; onManual: () => void })` — nút theo spec mục 5; `not_found` + đăng nhập + có barcode → `ProductRequestForm`; `not_found` + khách → link `/login` "Đăng nhập để gửi yêu cầu bổ sung".
- `ProductRequestForm({ barcode }: { barcode: string })` — `createProductRequest`; chữ thành công/409/lỗi theo spec mục 5; `maxLength` 200 / 1000.

- [ ] **Step 1: Test thất bại** (mock `html5-qrcode` bằng `vi.mock` với lớp giả ghi lại `start/stop/scanFile`; mock `scanService`):

```ts
// ManualBarcodeInput
it('mã sai checksum → thông báo A1, không gọi onSubmit', …)
it('" 4006 381-333931 " → onSubmit("4006381333931", "barcode_manual")', …)   // Review Focus #5
// BarcodeImageUpload
it('scanFile trả mã hợp lệ → onSubmit(code, "barcode_image")', …)
it('scanFile lỗi → "Không đọc được mã vạch trong ảnh…"', …)
// CameraScanner
it('không có camera → onUnavailable', …)
it('một lần decode → chưa gọi; hai lần cùng mã → onSubmit(code, "barcode_camera") một lần', …)
it('paused → không gọi onSubmit', …)
it('unmount → stop()', …)                                         // Review Focus #1
// ScanErrorPanel
it.each(['invalid','unavailable','rate_limited','network'])('%s → đúng thông báo', …)
it('not_found + khách → link đăng nhập', …)
it('not_found + đăng nhập → form với barcode chỉ đọc', …)
// ProductRequestForm
it('gửi thành công → "Đã gửi yêu cầu. Cảm ơn bạn!"', …)
it('409 DUPLICATE_REQUEST → "Bạn đã gửi yêu cầu cho sản phẩm này rồi."', …)
```

- [ ] **Step 2:** FAIL. **Step 3:** cài đặt. **Step 4:** PASS + lint + build.
- [ ] **Step 5: Commit** `feat(frontend): add barcode inputs, error panel and request form`

---

### Task 5: Trang quét, route và điểm vào

**Files:** Create `src/components/scan/PublicHeader.tsx`, `src/components/scan/ScanMethodTabs.tsx`, `src/pages/ScanPage.tsx` · Modify `src/App.tsx`, `src/components/student/StudentLayout.tsx`, `src/pages/HomePage.tsx` · Delete `src/pages/Home.tsx` · Test `tests/pages/ScanPage.test.tsx`

**Interfaces:**
- Consumes: Task 1–4.
- `PublicHeader()` — logo link `/`; `session` → link "Về Dashboard" `/dashboard`, không → "Đăng nhập" `/login`.
- `ScanMethodTabs` — tab "Barcode" (chọn) và "Ảnh sản phẩm" `disabled` kèm "Sắp ra mắt"; tab con Camera / Tải ảnh mã / Nhập mã số (Camera ẩn khi `cameraAvailable === false`).
- `ScanPage` — state: `submitting`, `error: { kind, barcode } | null`, `cameraAvailable`, `waking`. Mount: `wakeBackend()`; sau 3000 ms chưa xong → hiện "Đang khởi động máy chủ, vui lòng đợi…". `handleBarcode(code, method)`: bỏ qua nếu `submitting` (Review Focus #2) → `scanBarcode` → `navigate(\`/scan/products/${r.product.id}\`, { state: { result: r } })`; lỗi → `scanErrorKind(err instanceof ApiError ? err.code : undefined)`. Camera unavailable → ẩn tab camera, chọn "Tải ảnh mã", hiện ghi chú E2 (spec mục 4).
- `App.tsx`: route công khai `/scan` → `ScanPage`; thay `/scanner` bằng `<Navigate to="/scan" replace />` (đặt ngoài `ProtectedRoute`); bỏ import `Home`.
- `StudentLayout`: thêm `{ label: 'Quét sản phẩm', path: '/scan', icon: '⌁', end: false }` vào `navigationItems`.
- `HomePage`: thêm link "Quét sản phẩm" tới `/scan` cạnh các nút hiện có (cùng class `secondary-button`).

- [ ] **Step 1: Test thất bại** (mock `scanService`, `CameraScanner` bằng component giả có nút "giả lập decode", `AuthContext`):

```ts
it('header khách → "Đăng nhập"; có session → "Về Dashboard"', …)
it('tab "Ảnh sản phẩm" bị vô hiệu hóa, có "Sắp ra mắt"', …)
it('nhập mã đúng → scanBarcode(code,"barcode_manual") rồi chuyển tới /scan/products/:id với state', …)
it('đang gửi, camera decode thêm lần nữa → scanBarcode chỉ gọi 1 lần', …)        // Review Focus #2
it('ApiError PRODUCT_NOT_FOUND → panel A2', …)
it('TypeError (mất mạng) → "Không kết nối được máy chủ…"', …)
it('camera không khả dụng → ẩn tab Camera, chọn "Tải ảnh mã", hiện ghi chú E2', …)
it('wakeBackend chưa xong sau 3s → hiện "Đang khởi động máy chủ…"', …)   // fake timers
it('/scanner chuyển hướng tới /scan', …)
```

- [ ] **Step 2:** FAIL. **Step 3:** cài đặt; xóa `Home.tsx`. **Step 4:** PASS + lint + build.
- [ ] **Step 5: Kiểm tra thủ công** — `npm run dev`, mở `http://localhost:5173/scan` ở khổ 375px và desktop: tab hiển thị đúng, nhập mã sai hiện A1, không có backend thì nhập mã đúng hiện "Không kết nối được máy chủ…". Mở `/scanner` → về `/scan`. Ghi lại nếu không chạy được.
- [ ] **Step 6: Commit** `feat(frontend): add public scan page and entry points`
