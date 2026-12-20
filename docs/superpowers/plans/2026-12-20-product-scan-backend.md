# Product Scan Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Backend Express cho use case quét sản phẩm bằng barcode: tra cứu (DB → Open Food Facts → cache), tính chỉ số xanh có nguồn, lịch sử quét, yêu cầu bổ sung, API admin.

**Architecture:** Lớp `routes → controllers → services`. Hàm thuần (`barcode`, `greenScore/*`) không gọi DB/mạng; repo bọc Supabase; `scanService` nhận repo + OFF client qua tham số (dependency injection) để test không cần Supabase thật. `app.ts` tạo Express app, `server.ts` chỉ `listen`, để supertest dùng được.

**Tech Stack:** Node 24, Express 5, TypeScript (NodeNext, ESM), Supabase JS, zod, express-rate-limit, vitest, supertest.

**Spec:** `docs/superpowers/specs/2026-12-20-product-scan-backend-design.md` (đọc mục 4–6 trước khi làm task tương ứng).

## Global Constraints

- Mọi lệnh chạy trong `backend/`. Import nội bộ dùng đuôi `.js` (NodeNext ESM), vd `import { x } from './barcode.js'`.
- Test đặt trong `backend/tests/` (không đặt trong `src/`, vì `tsc` build `src/` ra `dist/`).
- Lỗi trả về: `{ "error": "<thông báo tiếng Việt>", "code": "<MÃ>" }`. Thông báo cho người dùng bằng tiếng Việt.
- Không gọi Supabase hay OFF thật trong `npm test`.
- Mọi hằng số trong `src/services/greenScore/` có comment nguồn (URL + commit SHA nếu chép từ OFF) hoặc ghi `// Lựa chọn của nhóm (v1.0)`.
- `METHOD_VERSION = '1.0'`.
- Hạng: A+ ≥ 90, A ≥ 75, B ≥ 60, C ≥ 45, D ≥ 30, E ≥ 15, F < 15 (so trên điểm gốc, không kẹp).
- Tổng điều chỉnh **dương** tối đa +25; nhãn tối đa +20; bao bì tối thiểu −15; dầu cọ không RSPO −10; vận chuyển = 0 (không đưa vào danh sách).
- Rate limit: `/api/scan/*` 30 lượt/phút/IP; `POST /api/product-requests` 10 lượt/giờ/người dùng.
- OFF: timeout 5000 ms mỗi kho, header `User-Agent` = `config.offUserAgent`.
- Commit message kết thúc bằng dòng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Barcode có khoảng trắng / gạch nối khi nhập tay** (vd `"893 4673 123456"`) → được chuẩn hóa trước khi kiểm checksum, không báo sai. Test ở Task 3.
2. **Token hết hạn gửi kèm khi quét** → `optionalAuth` coi như khách, quét vẫn thành công với `saved: false`, không trả 401. Test ở Task 8.
3. **OFF trả sản phẩm nhưng thiếu gần hết trường** (không tên, không bao bì) → vẫn lưu cache với `product_name` dự phòng `"Sản phẩm <barcode>"`, trả `greenScore: null` thay vì lỗi 500. Test ở Task 5.
4. **Hai người quét cùng một barcode mới cùng lúc** → lần insert cache thứ hai vi phạm `unique(barcode)`; repo phải xử lý bằng upsert theo `barcode` để không trả 500. Test ở Task 7 (repo giả ném lỗi trùng → service đọc lại).
5. **Điểm OFF có sẵn nằm ngoài 0–100 hoặc là chuỗi** → ép số, giữ điểm gốc để xếp hạng, không NaN. Test ở Task 6.

---

## File Structure

```
backend/
├── .env.example                         (mới) biến môi trường
├── vitest.config.ts                     (mới) env giả cho test
├── AGENTS.md → đặt ở thư mục gốc repo  (Task 12)
├── supabase/migrations/001_product_scan.sql
├── supabase/seed/category_baselines.sql
├── supabase/seed/products.sql
├── scripts/check-off.ts                 (Task 11)
├── src/
│   ├── app.ts                           createApp(): Express
│   ├── server.ts                        (sửa) chỉ listen
│   ├── config.ts                        (sửa) + offUserAgent
│   ├── errors.ts                        AppError, errorHandler, notFoundHandler
│   ├── middleware/{auth.ts (sửa), rateLimit.ts, validate.ts}
│   ├── types/product.ts
│   ├── services/barcode.ts
│   ├── services/greenScore/{mappings.ts, baseline.ts, grade.ts, adjustments.ts, index.ts}
│   ├── services/openFoodFacts.ts
│   ├── services/repos/{types.ts, productRepo.ts, baselineRepo.ts, scanRepo.ts, productRequestRepo.ts}
│   ├── services/scanService.ts
│   ├── services/vision/{VisionProvider.ts, index.ts}
│   ├── controllers/{scan.controller.ts, product.controller.ts, scanHistory.controller.ts,
│   │                productRequest.controller.ts, admin/product.controller.ts, admin/productRequest.controller.ts}
│   └── routes/{scan.routes.ts, product.routes.ts, scanHistory.routes.ts, productRequest.routes.ts,
│               admin/product.routes.ts, admin/productRequest.routes.ts}
└── tests/  (mirror theo tên file: tests/services/barcode.test.ts, tests/routes/scan.test.ts, …)
```

---

### Task 1: Nền tảng test, app factory, xử lý lỗi

**Files:**
- Modify: `backend/package.json`, `backend/src/server.ts`, `backend/src/config.ts`
- Create: `backend/vitest.config.ts`, `backend/.env.example`, `backend/src/app.ts`, `backend/src/errors.ts`, `backend/src/middleware/validate.ts`
- Test: `backend/tests/app.test.ts`

**Interfaces:**
- Produces:
  - `createApp(): express.Express` (`src/app.ts`) — gắn helmet, cors, json, morgan (bỏ qua khi `NODE_ENV==='test'`), `/api/health`, các router hiện có, `notFoundHandler`, `errorHandler`.
  - `class AppError extends Error { constructor(status: number, code: string, message: string) }` (`src/errors.ts`)
  - `notFoundHandler` → `404 { error: 'Không tìm thấy', code: 'NOT_FOUND' }`
  - `errorHandler` → `AppError`: dùng status/code/message; lỗi khác: log + `500 { error: 'Lỗi máy chủ', code: 'INTERNAL' }`.
  - `validate(schemas: { body?: ZodType; query?: ZodType; params?: ZodType })` (`src/middleware/validate.ts`) — parse và gán lại `req.body` / `res.locals.query` / `req.params`; lỗi → `AppError(400, 'VALIDATION_ERROR', <message đầu tiên của zod>)`. (Express 5: `req.query` là getter, nên query đã parse lưu ở `res.locals.query`.)
  - `config.offUserAgent: string` (bắt buộc, env `OFF_USER_AGENT`).

- [ ] **Step 1: Cài phụ thuộc và script**

Run: `npm i zod express-rate-limit && npm i -D vitest supertest @types/supertest`
Thêm script: `"test": "vitest run"`, `"test:watch": "vitest"`, `"check:off": "tsx scripts/check-off.ts"`.
`vitest.config.ts`: `test.include = ['tests/**/*.test.ts']`, `test.env = { NODE_ENV: 'test', SUPABASE_URL: 'http://localhost:54321', SUPABASE_SERVICE_ROLE_KEY: 'test-key', OFF_USER_AGENT: 'GreenHabit-test/1.0' }`.
`.env.example`: `PORT`, `CORS_ORIGIN`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET`, `OFF_USER_AGENT=GreenHabit/1.0 (email-nhom@example.com)`, `VISION_PROVIDER=`.

- [ ] **Step 2: Viết test thất bại** `tests/app.test.ts`

```ts
it('GET /api/health → 200 {status:"ok"}', ...)
it('route không tồn tại → 404 {error:"Không tìm thấy", code:"NOT_FOUND"}', ...)
it('AppError ném trong route → đúng status/code/message', ...)   // gắn route tạm vào createApp() trong test
it('lỗi thường → 500 {error:"Lỗi máy chủ", code:"INTERNAL"}', ...)
it('validate body sai → 400 code VALIDATION_ERROR', ...)
```

- [ ] **Step 3:** `npm test` → FAIL (chưa có `createApp`).
- [ ] **Step 4:** Tạo `app.ts`, `errors.ts`, `validate.ts`; `server.ts` chỉ còn `createApp().listen(config.port, …)`. Để test gắn route tạm được, `createApp(extra?: (app) => void)` gọi `extra` trước khi gắn `notFoundHandler`.
- [ ] **Step 5:** `npm test && npm run lint && npm run build` → PASS.
- [ ] **Step 6: Commit** `chore(backend): add test setup, app factory and error handling`

---

### Task 2: Migration, seed và kiểu dữ liệu

**Files:**
- Create: `backend/supabase/migrations/001_product_scan.sql` (chép nguyên khối SQL ở spec mục 4)
- Create: `backend/supabase/seed/category_baselines.sql`, `backend/supabase/seed/products.sql`
- Create: `backend/src/types/product.ts`

**Interfaces:**
- Produces (`src/types/product.ts`):

```ts
export type BaselineKind = 'food' | 'beverage' | 'nonfood'
export interface CategoryBaseline { code: string; kind: BaselineKind; name: string; efSingleScore: number | null; baselineScore: number | null; source: string }
export type DataSource = 'manual' | 'openfoodfacts' | 'user_request'
export interface Product {
  id: string; barcode: string | null; productName: string; brand: string | null; size: string | null; imageUrl: string | null
  baselineCode: string | null; originCountry: string | null
  packagingMaterials: string[]; certifications: string[]
  energyLabelStars: number | null; containsPalmOil: boolean | null; palmOilRspo: boolean | null
  offEnvironmentalScore: number | null; dataSource: DataSource; verified: boolean
}
export type NewProduct = Omit<Product, 'id'> & { rawData?: unknown }
export type Grade = 'A+' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F'
export type AdjustmentKey = 'labels' | 'epi' | 'packaging' | 'palm_oil' | 'energy_label'
export interface Adjustment { key: AdjustmentKey; value: number; reason: string; source: string }
export type Confidence = 'high' | 'medium' | 'low'
export interface GreenScore { score: number; grade: Grade; baseline: { value: number; source: string }; adjustments: Adjustment[]; confidence: Confidence; methodVersion: string }
export interface GreenScoreResult { greenScore: GreenScore | null; insufficientDataReason: string | null }
export type ScanMethod = 'barcode_camera' | 'barcode_image' | 'barcode_manual' | 'image'
```

Quy ước mã: `packagingMaterials` và `certifications` dùng **tag của OFF** (vd `en:glass`, `en:organic`); nhãn loại I không có trong OFF dùng `vn:nhan-sinh-thai-viet-nam`, `sg:singapore-green-label`, `th:thai-green-label` (EU Ecolabel dùng tag OFF `en:eu-ecolabel`). `originCountry` là ISO alpha-2 viết hoa.

- [ ] **Step 1:** Viết migration theo spec mục 4.
- [ ] **Step 2:** `category_baselines.sql`: `insert … on conflict (code) do update`. Ghi sẵn **cấu trúc + 1 dòng ví dụ mỗi kind** lấy từ nguồn thật: food/beverage từ Agribalyse 3.2 Synthèse (cột score unique EF 3.1, https://www.data.gouv.fr/datasets/agribalyse-synthese), nonfood từ JRC EUR 31414 EN Bảng 14 / Ecobalyse; nonfood `baseline_score` tính theo công thức spec mục 5.2 (ghi phép tính trong `note`). Comment đầu file hướng dẫn nhóm bổ sung.
- [ ] **Step 3:** `products.sql`: chỉ cấu trúc `insert` + comment hướng dẫn "barcode và thông tin kiểm tra trên bao bì thật"; **không** ghi barcode giả.
- [ ] **Step 4: Kiểm tra** — chạy migration rồi seed trong Supabase SQL Editor (hoặc `psql`) của project dev. Expected: không lỗi; `select count(*) from category_baselines` ≥ 3. Nếu không có quyền vào Supabase, ghi rõ trong báo cáo task là bước này chưa chạy.
- [ ] **Step 5:** `npm run build` → PASS.
- [ ] **Step 6: Commit** `feat(backend): add product scan schema, seeds and types`

---

### Task 3: Barcode

**Files:** Create `backend/src/services/barcode.ts` · Test `backend/tests/services/barcode.test.ts`

**Interfaces:**
- Produces: `normalizeBarcode(input: string): string` (bỏ khoảng trắng và `-`); `isValidEan(code: string): boolean` (chỉ chữ số, độ dài 8 hoặc 13, checksum GS1 mod-10).

- [ ] **Step 1: Test thất bại**

```ts
expect(isValidEan('4006381333931')).toBe(true)    // EAN-13 hợp lệ
expect(isValidEan('4006381333932')).toBe(false)   // sai checksum
expect(isValidEan('96385074')).toBe(true)         // EAN-8 hợp lệ
expect(isValidEan('96385075')).toBe(false)
expect(isValidEan('40063813339')).toBe(false)     // sai độ dài
expect(isValidEan('40063813339a1')).toBe(false)
expect(normalizeBarcode(' 4006 381-333931 ')).toBe('4006381333931')   // Review Focus #1
```

- [ ] **Step 2:** `npx vitest run tests/services/barcode.test.ts` → FAIL.
- [ ] **Step 3:** Cài đặt.
- [ ] **Step 4:** Chạy lại → PASS.
- [ ] **Step 5: Commit** `feat(backend): add EAN barcode validation`

---

### Task 4: Điểm nền và xếp hạng

**Files:** Create `backend/src/services/greenScore/baseline.ts`, `grade.ts` · Test `backend/tests/services/greenScore/baseline.test.ts`

**Interfaces:**
- Produces:
  - `foodBaseline(x: number): number` = `100 − 20·ln(10x+1) / ln(2 + 1/(100x⁴))`, kẹp [0,100]
  - `beverageBaseline(x: number): number` = `−36·ln(100x+1) + 150`, kẹp [0,100]
  - `baselineFor(b: CategoryBaseline): { value: number; source: string } | null` — food/beverage dùng công thức với `efSingleScore`; nonfood dùng `baselineScore`; thiếu số → `null`. `source` = `b.source`.
  - `gradeFor(score: number): Grade`

- [ ] **Step 1: Test thất bại** — giá trị tính tay từ công thức:

```ts
expect(foodBaseline(0)).toBe(100)
expect(beverageBaseline(0)).toBe(100)              // 150 kẹp về 100
expect(beverageBaseline(0.1)).toBeCloseTo(-36*Math.log(11) + 150, 5)   // ≈ 63.68
expect(beverageBaseline(1)).toBe(0)                // ≈ -16.1 kẹp về 0
expect(foodBaseline(1)).toBeCloseTo(Math.max(0, 100 - 20*Math.log(11)/Math.log(2 + 1/100)), 5)
expect(foodBaseline(1000)).toBe(0)                 // kẹp dưới
expect(gradeFor(90)).toBe('A+'); expect(gradeFor(89.9)).toBe('A')
expect(gradeFor(75)).toBe('A');  expect(gradeFor(60)).toBe('B'); expect(gradeFor(45)).toBe('C')
expect(gradeFor(30)).toBe('D');  expect(gradeFor(15)).toBe('E'); expect(gradeFor(14.9)).toBe('F')
expect(gradeFor(120)).toBe('A+'); expect(gradeFor(-5)).toBe('F')
expect(baselineFor({ kind:'nonfood', baselineScore: 42, efSingleScore: null, … })).toEqual({ value: 42, source: … })
expect(baselineFor({ kind:'food', efSingleScore: null, … })).toBeNull()
```

- [ ] **Step 2:** chạy → FAIL. **Step 3:** cài đặt, comment nguồn: `openfoodfacts-server/lib/ProductOpener/EnvironmentalScore.pm` (ghi commit SHA đã đọc). **Step 4:** chạy → PASS.
- [ ] **Step 5: Commit** `feat(backend): add green score baseline and grading`

---

### Task 5: Bảng tra và các điều chỉnh

**Files:** Create `backend/src/services/greenScore/mappings.ts`, `adjustments.ts` · Test `backend/tests/services/greenScore/adjustments.test.ts`

**Interfaces:**
- Produces (`mappings.ts`):
  - `PACKAGING_MATERIAL_SCORES: Record<string, number>` — chép từ `external-data/environmental_score/data/fr_packaging_materials.csv` của openfoodfacts-server (key = tag OFF, vd `en:glass` → 81).
  - `LABEL_BONUSES: Record<string, number>` — chép bảng nhãn trong `EnvironmentalScore.pm`; thêm `vn:nhan-sinh-thai-viet-nam`, `en:eu-ecolabel`, `sg:singapore-green-label`, `th:thai-green-label` = 15 (`// Lựa chọn của nhóm (v1.0)`).
  - `COUNTRY_EPI: Record<string, number>` — key ISO alpha-2, giá trị EPI từ `fr_countries.csv` (VN = 50).
  - `ENERGY_LABEL_BONUS: Record<1|2|3|4|5, number>` = `{5:10, 4:5, 3:0, 2:-5, 1:-10}` (lựa chọn của nhóm).
  - Mỗi bảng có comment: URL file nguồn + commit SHA.
- Produces (`adjustments.ts`): `computeAdjustments(p: Product): { adjustments: Adjustment[]; missing: Array<'packaging' | 'labels' | 'origin'> }`
  - `labels`: max `LABEL_BONUSES` trên `certifications`, tối đa 20; chỉ thêm khi > 0. `certifications` rỗng → `missing` có `'labels'`.
  - `epi`: chỉ khi không có bonus nhãn và `originCountry` có trong bảng: `Math.round(EPI/10 − 5)`; bỏ qua khi = 0. `originCountry` null → `missing` có `'origin'`.
  - `packaging`: trung bình điểm các tag có trong bảng → `Math.max(-15, Math.round(avg/10 − 10))`; không có tag nào nhận ra → `missing` có `'packaging'`, không thêm.
  - `palm_oil`: `containsPalmOil === true && palmOilRspo !== true` → −10.
  - `energy_label`: khi `energyLabelStars` có giá trị; bỏ khi = 0.
  - `reason` tiếng Việt (vd `"Bao bì: thủy tinh"`), `source` ghi tên file/nguồn.

- [ ] **Step 0:** Tải 3 file nguồn từ GitHub openfoodfacts-server (nhánh `main`), ghi commit SHA, chép giá trị vào `mappings.ts`. Nếu file đổi tên/vị trí, tìm trong repo và ghi đường dẫn thực tế.
- [ ] **Step 1: Test thất bại** (dùng helper `makeProduct(overrides)` trong `tests/helpers.ts`):

```ts
// nhãn: lấy max, chặn 20
certifications: ['vn:nhan-sinh-thai-viet-nam'] → labels = 15
certifications: ['en:organic', 'vn:nhan-sinh-thai-viet-nam'] → labels = max(LABEL_BONUSES['en:organic'], 15), ≤ 20
// EPI bị bỏ khi có bonus nhãn; VN = 0 nên không xuất hiện
originCountry 'VN', certifications [] → không có 'epi'
// bao bì
packagingMaterials ['en:glass'] → packaging = Math.max(-15, Math.round(PACKAGING_MATERIAL_SCORES['en:glass']/10 - 10))
packagingMaterials [tag có điểm 0] → packaging = -10 ; không bao giờ < -15
packagingMaterials ['unknown-tag'] → missing chứa 'packaging'
// dầu cọ
containsPalmOil true, palmOilRspo false → palm_oil = -10 ; palmOilRspo true → không có
// nhãn năng lượng
energyLabelStars 5 → +10 ; 1 → -10 ; 3 → không có
```

- [ ] **Step 2:** chạy → FAIL. **Step 3:** cài đặt. **Step 4:** chạy → PASS.
- [ ] **Step 5: Commit** `feat(backend): add green score adjustments with sourced mappings`

---

### Task 6: `computeGreenScore`

**Files:** Create `backend/src/services/greenScore/index.ts` · Test `backend/tests/services/greenScore/index.test.ts`

**Interfaces:**
- Consumes: `baselineFor`, `gradeFor` (Task 4); `computeAdjustments` (Task 5).
- Produces: `METHOD_VERSION = '1.0'`; `computeGreenScore(p: Product, baseline: CategoryBaseline | null): GreenScoreResult`
  1. `p.offEnvironmentalScore` là số hữu hạn (ép `Number()`) → `score` = nó, `baseline = { value: score, source: 'Open Food Facts Green-Score' }`, `adjustments: []`, `confidence: 'high'`.
  2. Ngược lại `baselineFor(baseline)`; null → `{ greenScore: null, insufficientDataReason: 'Chưa xác định được ngành hàng' }`.
  3. `score = base + min(25, Σ dương) + Σ âm`, làm tròn 1 chữ số thập phân; `grade = gradeFor(score)`.
  4. `confidence`: `missing.length >= 2` → `low`; else food/beverage + `verified` → `high`; else `medium`.

- [ ] **Step 1: Test thất bại**

```ts
it('dùng điểm OFF có sẵn', …)            // offEnvironmentalScore 72 → score 72, grade 'B', confidence 'high', adjustments []
it('điểm OFF ngoài 0–100 vẫn xếp hạng theo điểm gốc', …)   // 112 → 'A+' ; -8 → 'F'  (Review Focus #5)
it('điểm OFF dạng chuỗi "64" → 64', …)
it('không baseline → greenScore null + lý do', …)
it('chặn tổng điều chỉnh dương ở +25', …)  // nonfood baselineScore 50, labels 20 + energy 10 → score 75 (không phải 80)
it('điều chỉnh âm không bị chặn bởi +25', …) // baseline 50, packaging -10, palm_oil -10 → 30
it('confidence low khi thiếu ≥ 2 trong packaging/labels/origin', …)
it('confidence medium cho nonfood dù verified', …)
it('methodVersion = "1.0"', …)
```

- [ ] **Step 2:** FAIL. **Step 3:** cài đặt. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(backend): compute green score`

---

### Task 7: Repo Supabase và client Open Food Facts

**Files:**
- Create: `backend/src/services/repos/types.ts`, `productRepo.ts`, `baselineRepo.ts`, `scanRepo.ts`, `productRequestRepo.ts`, `backend/src/services/openFoodFacts.ts`
- Test: `backend/tests/services/openFoodFacts.test.ts`

**Interfaces:**
- Produces (`repos/types.ts`) — interface để service và test dùng chung:

```ts
export interface ProductRepo {
  findByBarcode(barcode: string): Promise<Product | null>
  findById(id: string): Promise<Product | null>
  upsertByBarcode(p: NewProduct): Promise<Product>          // on conflict (barcode) → trả bản ghi hiện có (Review Focus #4)
  search(q: string, limit: number, offset: number): Promise<Product[]>   // barcode khớp chính xác hoặc product_name % q (pg_trgm, qua rpc hoặc ilike)
  create(p: NewProduct): Promise<Product>
  update(id: string, patch: Partial<NewProduct>): Promise<Product | null>
  remove(id: string): Promise<boolean>
}
export interface BaselineRepo { findByCode(code: string): Promise<CategoryBaseline | null> }
export interface ScanRecord { id: string; scannedAt: string; method: ScanMethod; greenScore: number | null; greenGrade: Grade | null; product: Pick<Product, 'id' | 'productName' | 'brand' | 'imageUrl'> }
export interface ScanRepo {
  insert(s: { userId: string; productId: string; method: ScanMethod; greenScore: number | null; greenGrade: Grade | null; methodVersion: string }): Promise<void>
  listByUser(userId: string, limit: number, before?: string): Promise<ScanRecord[]>
}
export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED'
export interface ProductRequest { id: string; userId: string; barcode: string; productName: string | null; note: string | null; status: RequestStatus; createdAt: string; reviewedBy: string | null; reviewedAt: string | null }
export interface ProductRequestRepo {
  create(r: { userId: string; barcode: string; productName?: string; note?: string }): Promise<ProductRequest>  // vi phạm unique index pending → throw AppError(409,'DUPLICATE_REQUEST','Bạn đã gửi yêu cầu cho sản phẩm này')
  list(status?: RequestStatus): Promise<ProductRequest[]>
  review(id: string, status: 'APPROVED' | 'REJECTED', reviewerId: string): Promise<ProductRequest | null>
}
```

  Mỗi file repo export `supabaseXxxRepo: XxxRepo` dùng `supabase` từ `src/config/supabase.ts`, chuyển snake_case ↔ camelCase. Lỗi Postgres `23505` → xử lý như trên; lỗi khác → throw.

- Produces (`openFoodFacts.ts`):
  - `type OffLookup = { found: true; product: NewProduct } | { found: false }`
  - `lookupOff(barcode: string, fetchImpl: typeof fetch = fetch): Promise<OffLookup>` — gọi song song `https://world.openfoodfacts.org`, `https://world.openbeautyfacts.org`, `https://world.openproductsfacts.org` `/api/v2/product/{barcode}.json?fields=…`, mỗi request `AbortSignal.timeout(5000)` + header `User-Agent`. Kho nào `status === 1` đầu tiên → found. Tất cả `status 0`/404 → `{ found: false }`. **Tất cả lỗi mạng/timeout** (không kho nào trả lời hợp lệ) → throw `AppError(503, 'LOOKUP_UNAVAILABLE', 'Không tra cứu được dữ liệu sản phẩm lúc này, vui lòng thử lại sau')`.
  - `offToProduct(barcode: string, off: Record<string, unknown>): NewProduct` — `product_name` (dự phòng `product_name_vi`, `product_name_en`, cuối cùng `` `Sản phẩm ${barcode}` ``), `brands` (lấy phần trước dấu phẩy đầu), `quantity` → size, `image_front_url`, `packaging_materials_tags`, `labels_tags`, origin: tag đầu của `origins_tags` đổi sang ISO alpha-2 bằng bảng nhỏ trong file (chỉ cần các nước phổ biến; không có → null), palm oil: `ingredients_analysis_tags` chứa `en:palm-oil` → true, `en:palm-oil-free` → false, else null; `palmOilRspo`: `labels_tags` chứa `en:roundtable-on-sustainable-palm-oil` (hoặc tag RSPO thực tế trong OFF); `offEnvironmentalScore`: `environmental_score_score ?? ecoscore_score ?? null`; `baselineCode`: `environmental_score_data.agribalyse.code ?? ecoscore_data.agribalyse.code` → `'agb:' + code`, else null; `dataSource: 'openfoodfacts'`, `verified: false`, `rawData: off`.

- [ ] **Step 1: Test thất bại** (`fetchImpl` giả):

```ts
it('kho Food trả status 1 → found, map đủ trường', …)        // fixture JSON tối giản trong test
it('chỉ kho Beauty có → found', …)
it('cả 3 status 0 → found false', …)
it('cả 3 ném lỗi/timeout → AppError 503 LOOKUP_UNAVAILABLE', …)
it('một kho lỗi, hai kho status 0 → found false (không 503)', …)
it('thiếu tên → "Sản phẩm <barcode>", thiếu bao bì → []', …)   // Review Focus #3
it('gửi header User-Agent từ config', …)
```

- [ ] **Step 2:** FAIL. **Step 3:** cài đặt OFF client + 4 repo (repo không có unit test; được kiểm qua smoke test ở Task 12). **Step 4:** PASS + `npm run build`.
- [ ] **Step 5: Commit** `feat(backend): add Supabase repos and Open Food Facts client`

---

### Task 8: Auth middleware và rate limit

**Files:** Modify `backend/src/middleware/auth.ts` · Create `backend/src/middleware/rateLimit.ts` · Test `backend/tests/middleware/auth.test.ts`

**Interfaces:**
- Produces:
  - `requireAuth` (giữ tên) — lỗi đổi sang `AppError(401, 'UNAUTHORIZED', 'Chưa đăng nhập' | 'Token không hợp lệ')`.
  - `optionalAuth` — có token hợp lệ → `req.user`; thiếu/sai token → tiếp tục như khách (Review Focus #2).
  - `requireAdmin` — đặt sau `requireAuth`; đọc `profiles.role` theo `req.user.id`; khác `'admin'` → `AppError(403, 'FORBIDDEN', 'Không có quyền truy cập')`.
  - `scanLimiter` (30/phút, key IP), `productRequestLimiter` (10/giờ, key `req.user!.id`); vượt → `429 { error: 'Bạn thao tác quá nhanh, vui lòng thử lại sau', code: 'RATE_LIMITED' }`. Bật `standardHeaders: 'draft-7'`, `legacyHeaders: false`.

- [ ] **Step 1: Test thất bại** — `vi.mock('../../src/config/supabase.js')` với `auth.getUser` và `from('profiles')` giả; gắn route thử qua `createApp(extra)`:

```ts
it('optionalAuth: không token → req.user undefined, 200', …)
it('optionalAuth: token hết hạn → vẫn 200, req.user undefined', …)
it('optionalAuth: token hợp lệ → req.user.id', …)
it('requireAuth: không token → 401 UNAUTHORIZED', …)
it('requireAdmin: role user → 403 FORBIDDEN ; role admin → 200', …)
it('scanLimiter: lượt thứ 31 trong 1 phút → 429 RATE_LIMITED', …)
```

- [ ] **Step 2:** FAIL. **Step 3:** cài đặt. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(backend): add optional auth, admin guard and rate limits`

---

### Task 9: `scanService`

**Files:** Create `backend/src/services/scanService.ts` · Test `backend/tests/services/scanService.test.ts`

**Interfaces:**
- Consumes: interface repo + `lookupOff` (Task 7), `computeGreenScore` (Task 6), `normalizeBarcode`/`isValidEan` (Task 3).
- Produces:

```ts
export interface ScanDeps { products: ProductRepo; baselines: BaselineRepo; scans: ScanRepo; lookupOff: (barcode: string) => Promise<OffLookup> }
export interface ProductView extends GreenScoreResult { product: Product }
export function createScanService(deps: ScanDeps): {
  scanBarcode(input: { barcode: string; method: ScanMethod; userId?: string }): Promise<ProductView & { saved: boolean }>
  getProduct(id: string): Promise<ProductView>          // không có → AppError(404,'PRODUCT_NOT_FOUND','Không tìm thấy sản phẩm')
}
export const scanService = createScanService({ /* supabase repos + lookupOff */ })
```

  `scanBarcode`: normalize → sai → `AppError(400,'INVALID_BARCODE','Mã barcode không hợp lệ, vui lòng kiểm tra lại')`; DB → OFF → `upsertByBarcode`; không thấy → `AppError(404,'PRODUCT_NOT_FOUND','Chưa có dữ liệu cho sản phẩm này')`; baseline theo `product.baselineCode`; tính điểm; `userId` có → `scans.insert` (kể cả `greenScore` null), `saved: true`; khách → `saved: false`. Lỗi 503 từ `lookupOff` để nguyên chuyển lên.

- [ ] **Step 1: Test thất bại** (repo giả bằng object + `vi.fn()`):

```ts
it('barcode sai → 400 INVALID_BARCODE, không gọi repo', …)
it('có trong DB → không gọi OFF, trả điểm', …)
it('không có trong DB, OFF có → upsert rồi trả kết quả', …)
it('upsert gặp trùng (repo trả bản ghi có sẵn) → vẫn 200', …)   // Review Focus #4
it('không có ở đâu → 404 PRODUCT_NOT_FOUND', …)
it('OFF 503 → lỗi 503 chuyển lên', …)
it('khách → saved false, không gọi scans.insert', …)
it('đã đăng nhập → scans.insert với methodVersion "1.0", saved true', …)
it('sản phẩm thiếu baseline → greenScore null, vẫn lưu lịch sử khi đăng nhập', …)
it('getProduct id không tồn tại → 404', …)
```

- [ ] **Step 2:** FAIL. **Step 3:** cài đặt. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(backend): add scan service orchestration`

---

### Task 10: Route người dùng + quét ảnh (501)

**Files:**
- Create: controllers + routes `scan`, `product`, `scanHistory`, `productRequest`; `src/services/vision/VisionProvider.ts` (interface ở spec mục 7), `src/services/vision/index.ts` (`getVisionProvider(): VisionProvider | null`, luôn `null` ở đợt này)
- Modify: `src/app.ts` (gắn router)
- Test: `backend/tests/routes/user.test.ts`

**Interfaces:**
- Consumes: `scanService` (Task 9), repo (Task 7), middleware (Task 1, 8).
- Produces (HTTP, chi tiết response ở spec mục 6.1):
  - `POST /api/scan/barcode` — `scanLimiter`, `optionalAuth`, body zod `{ barcode: string(1..32), method: enum(barcode_camera, barcode_image, barcode_manual) }`.
  - `POST /api/scan/image` — `scanLimiter`, `optionalAuth`; `getVisionProvider()` null → `AppError(501,'NOT_IMPLEMENTED','Chức năng quét hình ảnh chưa được hỗ trợ')`.
  - `GET /api/products/:id` — `optionalAuth`, params `id` uuid.
  - `GET /api/scans/me` — `requireAuth`, query `{ limit: coerce int 1..50 = 20, before?: ISO datetime }` → `{ items: ScanRecord[] }`.
  - `POST /api/product-requests` — `requireAuth`, `productRequestLimiter`, body `{ barcode (phải hợp lệ EAN sau normalize), productName?: string ≤ 200, note?: string ≤ 1000 }` → `201 ProductRequest`.
  - Controller chuyển `Product` ra JSON bỏ `rawData`, `baselineCode`, `offEnvironmentalScore` (đúng tập trường ở spec 6.1).

- [ ] **Step 1: Test thất bại** — `vi.mock` `scanService` và repo; supertest:

```ts
it('POST /api/scan/barcode hợp lệ → 200, body có product/greenScore/insufficientDataReason/saved', …)
it('POST /api/scan/barcode thiếu method → 400 VALIDATION_ERROR', …)
it('POST /api/scan/barcode service ném 404 → 404 PRODUCT_NOT_FOUND', …)
it('response không chứa rawData', …)
it('POST /api/scan/image → 501 NOT_IMPLEMENTED', …)
it('GET /api/scans/me không token → 401', …)
it('GET /api/scans/me limit=100 → 400', …)
it('POST /api/product-requests trùng → 409 DUPLICATE_REQUEST', …)
it('POST /api/product-requests barcode sai → 400', …)
```

- [ ] **Step 2:** FAIL. **Step 3:** cài đặt. **Step 4:** PASS + lint + build.
- [ ] **Step 5: Commit** `feat(backend): add scan, product, history and request endpoints`

---

### Task 11: Route admin + script đối chiếu OFF

**Files:**
- Create: controllers + routes `admin/product`, `admin/productRequest`; `backend/scripts/check-off.ts`; `backend/tests/fixtures/off/*.json`
- Modify: `src/app.ts`
- Test: `backend/tests/routes/admin.test.ts`, `backend/tests/services/greenScore/offReference.test.ts`

**Interfaces:**
- Produces (HTTP, spec mục 6.2; tất cả `requireAuth` + `requireAdmin`):
  - `GET /api/admin/products?q=&limit=20&offset=0` → `{ items: Product[] }`
  - `POST /api/admin/products` body zod theo `NewProduct` (không có `rawData`), mặc định `verified: true`, `dataSource: 'manual'` → 201
  - `PATCH /api/admin/products/:id` (partial) → 200 / 404 `PRODUCT_NOT_FOUND`
  - `DELETE /api/admin/products/:id` → 204 / 404
  - `GET /api/admin/product-requests?status=PENDING` → `{ items: ProductRequest[] }`
  - `PATCH /api/admin/product-requests/:id` body `{ status: 'APPROVED' | 'REJECTED' }` → 200 / 404 `REQUEST_NOT_FOUND`
  - `npm run check:off <barcode>`: gọi `lookupOff` thật, in `offEnvironmentalScore`, `baselineCode`, và (nếu có `ef_total` trong `raw_data.environmental_score_data.agribalyse`) so `foodBaseline/beverageBaseline(ef_total)` với `agribalyse.score` của OFF.

- [ ] **Step 1:** Chạy `npm run check:off` với 2–3 barcode thực phẩm phổ biến có Green-Score trên OFF (chọn trên world.openfoodfacts.org, có cả 1 đồ uống). Lưu JSON phần `environmental_score_data.agribalyse` (`ef_total`, `score`, `is_beverage`) vào `tests/fixtures/off/<barcode>.json`.
- [ ] **Step 2: Test thất bại**

```ts
// offReference.test.ts — với mỗi fixture:
expect(Math.abs(baseline(fixture.ef_total) - fixture.score)).toBeLessThanOrEqual(1)
// admin.test.ts
it('user thường → 403 FORBIDDEN', …)
it('POST product thiếu productName → 400', …)
it('POST product → 201, verified true, dataSource manual', …)
it('PATCH product không tồn tại → 404 PRODUCT_NOT_FOUND', …)
it('PATCH request APPROVED → gọi repo.review với reviewerId = admin id', …)
```

- [ ] **Step 3:** FAIL (route chưa có; nếu offReference lệch > 1, đọc lại `EnvironmentalScore.pm` để sửa công thức Task 4 trước khi đi tiếp, và ghi lại trong commit).
- [ ] **Step 4:** cài đặt → PASS + lint + build.
- [ ] **Step 5: Commit** `feat(backend): add admin endpoints and OFF reference check`

---

### Task 12: AGENTS.md, README và smoke test

**Files:** Create `AGENTS.md` (thư mục gốc repo) · Modify `backend/README.md` (thêm mục "Chức năng quét: chạy migration, seed, biến môi trường, endpoint")

- [ ] **Step 1:** Viết `AGENTS.md` theo spec mục 8, có: lệnh `npm run dev | test | lint | build` cho `frontend/` và `backend/`; quy ước ở Global Constraints của plan này; ranh giới module (spec mục 3); "FE không truy cập trực tiếp `products`, `product_scans`, `product_requests`, `category_baselines`"; "mọi hằng số chỉ số xanh phải có nguồn, đổi công thức thì tăng `METHOD_VERSION` và cập nhật spec"; liên kết tới use case, spec, plan.
- [ ] **Step 2: Smoke test với Supabase dev** (cần `.env` thật và đã chạy migration + seed ở Task 2):

```bash
npm run dev
curl -s localhost:4000/api/health
curl -s -X POST localhost:4000/api/scan/barcode -H 'Content-Type: application/json' -d '{"barcode":"<barcode có trên OFF>","method":"barcode_manual"}'
curl -s -X POST localhost:4000/api/scan/barcode -H 'Content-Type: application/json' -d '{"barcode":"4006381333932","method":"barcode_manual"}'
```

Expected: `{"status":"ok"}`; lần quét thứ nhất 200 có `greenScore` và `saved:false`, bản ghi mới trong `products` (`data_source='openfoodfacts'`); lần hai 400 `INVALID_BARCODE`. Nếu không có Supabase dev, ghi rõ bước này chưa chạy.
- [ ] **Step 3:** `npm test && npm run lint && npm run build` → tất cả PASS.
- [ ] **Step 4: Commit** `docs: add AGENTS.md and backend scan setup guide`
