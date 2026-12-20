# Thiết kế Backend: Quét và đánh giá sản phẩm (đợt 1 — nền + barcode)

> Ngày: 2026-12-20 · Trạng thái: chờ duyệt
>
> Use case: `docs/usecase-quet-danh-gia-san-pham.md`

## 1. Mục tiêu và phạm vi

**Mục tiêu:** dựng backend cho use case quét sản phẩm bằng barcode, trả về thông tin sản phẩm và chỉ số xanh có căn cứ đã công bố, đồng thời chuẩn bị repo để nhóm tiếp tục phát triển bằng Codex.

**Trong phạm vi đợt 1:**

- Schema + migration: `products`, `category_baselines`, `product_scans`, `product_requests`.
- Middleware `optionalAuth`, `requireAdmin`, rate limit.
- Quét barcode (camera / ảnh mã / nhập tay đều quy về một dãy số): DB nội bộ → Open Food Facts → cache.
- Tính chỉ số xanh (mục 5).
- Lịch sử quét, xem lại sản phẩm, yêu cầu bổ sung.
- API admin: quản lý sản phẩm, duyệt yêu cầu bổ sung.
- Interface `VisionProvider` (chưa có provider thật), endpoint quét ảnh trả `501`.
- `AGENTS.md`, seed dữ liệu, bộ test.

**Ngoài phạm vi:** frontend, nhận diện ảnh bằng AI, giao diện sửa `category_baselines`, tự làm mới cache OFF.

## 2. Quyết định đã chốt

| # | Quyết định |
|---|---|
| 1 | Khách được quét và xem kết quả, không lưu lịch sử. |
| 2 | Không hiển thị điểm ước tính; thiếu điểm nền → `greenScore: null`. |
| 3 | Không nhận diện được → chỉ cho nhập dãy số barcode. |
| 4 | Toàn bộ chức năng quét đi qua backend: FE → BE (Express) → Supabase. FE không truy cập trực tiếp các bảng của chức năng này. |
| 5 | Tổ chức code theo lớp `routes → controllers → services` như README. |
| 6 | Chỉ số xanh dựa trên PEF (EF 3.1) qua Agribalyse / JRC / Ecobalyse + điều chỉnh theo Green-Score của Open Food Facts + điều chỉnh riêng cho Việt Nam. |
| 7 | Thang hạng của OFF: A+ ≥ 90, A ≥ 75, B ≥ 60, C ≥ 45, D ≥ 30, E ≥ 15, F < 15. |
| 8 | Bước quy đổi điểm nền hàng phi thực phẩm là lựa chọn của nhóm, ghi rõ trong báo cáo. |
| 9 | Model AI nhận diện ảnh: chọn ở đợt sau bằng bộ test. |

## 3. Kiến trúc

```
backend/
├── supabase/
│   ├── migrations/001_product_scan.sql
│   └── seed/{category_baselines.sql, products.sql}
└── src/
    ├── config.ts                    # + offUserAgent, rate limit
    ├── middleware/
    │   ├── auth.ts                  # requireAuth (có sẵn) + optionalAuth + requireAdmin
    │   ├── rateLimit.ts
    │   └── validate.ts              # zod
    ├── routes/
    │   ├── scan.routes.ts
    │   ├── scanHistory.routes.ts
    │   ├── product.routes.ts
    │   ├── productRequest.routes.ts
    │   └── admin/{product.routes.ts, productRequest.routes.ts}
    ├── controllers/                 # 1 file / nhóm route; chỉ đọc request, gọi service, trả JSON
    ├── services/
    │   ├── barcode.ts               # hàm thuần: chuẩn hóa + checksum EAN-8/EAN-13
    │   ├── greenScore/
    │   │   ├── index.ts             # computeGreenScore — hàm thuần
    │   │   ├── baseline.ts          # công thức log của OFF
    │   │   ├── adjustments.ts       # bao bì, nhãn, EPI, dầu cọ, nhãn năng lượng
    │   │   ├── grade.ts
    │   │   └── mappings.ts          # bảng tra thẻ OFF → mã nội bộ, kèm nguồn
    │   ├── openFoodFacts.ts         # client OFF: song song 3 kho, timeout 5s, chuyển về Product
    │   ├── productRepo.ts
    │   ├── scanRepo.ts
    │   ├── productRequestRepo.ts
    │   ├── scanService.ts           # điều phối luồng quét
    │   └── vision/{VisionProvider.ts, index.ts}
    ├── errors.ts                    # AppError(status, code, message)
    └── types/product.ts
```

**Ranh giới:** `greenScore/*` và `barcode.ts` không gọi DB hay mạng. Repo chỉ truy vấn Supabase. `scanService` là nơi duy nhất ghép các bước. Controller không chứa logic nghiệp vụ.

**Luồng `POST /api/scan/barcode`:**

1. `optionalAuth` → `req.user` nếu token hợp lệ (token sai coi như khách, không trả 401).
2. Kiểm tra checksum → sai: `400 INVALID_BARCODE`.
3. `productRepo.findByBarcode` → có: sang bước 5.
4. `openFoodFacts.lookup` (song song Food / Beauty / Products Facts, lấy kết quả đầu tiên tìm thấy) → có: lưu `products` (`data_source='openfoodfacts'`, `verified=false`, `raw_data`); không có: `404 PRODUCT_NOT_FOUND`; cả 3 lỗi / quá thời gian: `503 LOOKUP_UNAVAILABLE`.
5. Lấy `category_baselines` theo `baseline_code` → `computeGreenScore`.
6. Nếu có `req.user` và có điểm → ghi `product_scans`.
7. Trả kết quả (mục 6).

## 4. Schema

```sql
create extension if not exists pg_trgm;

create table category_baselines (
  code text primary key,                 -- vd 'agb:19024' (Agribalyse), 'pefcr:liquid_detergent', 'ecobalyse:tshirt'
  kind text not null check (kind in ('food','beverage','nonfood')),
  name text not null,
  ef_single_score numeric,               -- mPt/kg (food/beverage, từ Agribalyse 3.2)
  baseline_score numeric,                -- 0–100 (nonfood, nhóm quy đổi — mục 5.2)
  source text not null,                  -- trích dẫn đầy đủ
  note text,
  check ((kind = 'nonfood') = (baseline_score is not null)),
  check ((kind <> 'nonfood') = (ef_single_score is not null))
);

create table products (
  id uuid primary key default gen_random_uuid(),
  barcode text unique,
  product_name text not null,
  brand text,
  size text,
  image_url text,
  baseline_code text references category_baselines(code),
  origin_country text,                   -- ISO 3166-1 alpha-2
  packaging_materials text[] not null default '{}',
  certifications text[] not null default '{}',
  energy_label_stars int check (energy_label_stars between 1 and 5),
  contains_palm_oil boolean,             -- null = chưa rõ
  palm_oil_rspo boolean,
  off_environmental_score numeric,       -- điểm OFF đã tính sẵn (nếu có)
  data_source text not null default 'manual' check (data_source in ('manual','openfoodfacts','user_request')),
  verified boolean not null default false,
  raw_data jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_name_trgm on products using gin (product_name gin_trgm_ops);

create table product_scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  product_id uuid not null references products on delete cascade,
  method text not null check (method in ('barcode_camera','barcode_image','barcode_manual','image')),
  green_score numeric,
  green_grade text,
  method_version text not null,
  scanned_at timestamptz not null default now()
);
create index product_scans_user on product_scans (user_id, scanned_at desc);

create table product_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  barcode text not null,
  product_name text,
  note text,
  status text not null default 'PENDING' check (status in ('PENDING','APPROVED','REJECTED')),
  reviewed_by uuid references auth.users,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create unique index product_requests_pending_unique
  on product_requests (user_id, barcode) where status = 'PENDING';

-- RLS bật, không có policy: chỉ backend (service role) truy cập.
alter table category_baselines enable row level security;
alter table products enable row level security;
alter table product_scans enable row level security;
alter table product_requests enable row level security;
```

Lịch sử quét được lưu cả khi `green_score` null (sản phẩm có nhưng chưa đủ dữ liệu), để người dùng vẫn xem lại được sản phẩm đã quét.

## 5. Chỉ số xanh (`methodVersion = "1.0"`)

**Tổng quát:** `score = baseline + adjustments`, trong đó **tổng ròng** các điều chỉnh (cộng và trừ gộp lại) bị chặn trên ở **+25**, đúng như code OFF (`EnvironmentalScore.pm`, commit `e0e9688`). `grade` xếp theo điểm gốc (mục 2, #7). Điểm gốc có thể > 100 hoặc < 0; FE chỉ giới hạn 0–100 khi vẽ.

### 5.1. Điểm nền — thực phẩm / đồ uống

1. Nếu `off_environmental_score` có giá trị → dùng nguyên điểm này làm **điểm cuối** (bỏ qua bước 2–3), `source = "Open Food Facts Green-Score"`.
2. Ngược lại, lấy `x = ef_single_score` (mPt/kg) của `baseline_code`:
   - `food`: `baseline = 100 − 20·ln(10x + 1) / ln(2 + 1/(100x⁴))`
   - `beverage`: `baseline = −36·ln(100x + 1) + 150`
   - kẹp `baseline` trong [0, 100].
   - Nguồn: `openfoodfacts-server/lib/ProductOpener/EnvironmentalScore.pm` (trích theo **code**, vì trang phương pháp trên web OFF ghi khác) và docs.score-environnemental.com.
3. Cộng điều chỉnh (5.3).

### 5.2. Điểm nền — phi thực phẩm

- `baseline = baseline_score` của `baseline_code` (0–100), đã được quy đổi sẵn khi seed.
- Dệt may: từ **Ecobalyse** (Pháp, hiệu lực 1/10/2025). Các nhóm khác: từ single score của **sản phẩm đại diện PEFCR** (JRC 2023, EUR 31414 EN, Bảng 14).
- **Quy đổi (lựa chọn của nhóm, v1.0):** trong tập các nhóm phi thực phẩm đã seed, `baseline_score = 100 × (ln xmax − ln x) / (ln xmax − ln xmin)`, với x là single score của nhóm. Hạn chế cần nêu trong báo cáo: các PEFCR dùng đơn vị chức năng khác nhau, nên phép so sánh giữa các nhóm chỉ mang tính tương đối.

### 5.3. Điều chỉnh

| Thành phần | Áp dụng | Giá trị | Nguồn |
|---|---|---|---|
| Nhãn sản xuất / sinh thái | mọi hàng | Nhãn có trong bảng nhãn của OFF: dùng đúng giá trị OFF (+10 / +15 / +20). Nhãn sinh thái loại I (Nhãn sinh thái VN, EU Ecolabel, Singapore Green Label, Thai Green Label): **+15**. Cộng dồn các nhãn rồi chặn ở +20 (như OFF). | OFF; mức +15 cho nhãn loại I là **lựa chọn của nhóm** |
| Chính sách môi trường quốc gia (EPI) | mọi hàng, chỉ khi không có bonus nhãn | `EPI/10 − 5` theo `fr_countries.csv` của OFF (VN = 0) | OFF |
| Vận chuyển | — | **0 ở v1.0** (bảng khoảng cách của OFF tính cho người tiêu dùng ở Pháp, không dùng được cho VN) | hạn chế, ghi trong báo cáo |
| Bao bì | mọi hàng | `round(packaging_score/10 − 10)`, tối thiểu −15. `packaging_score` = trung bình điểm vật liệu các thành phần theo `fr_packaging_materials.csv` của OFF. Không rõ bao bì → 0 và hạ độ tin cậy. | OFF; lấy trung bình là **đơn giản hóa của nhóm** |
| Dầu cọ không RSPO | mọi hàng | −10 | OFF; áp dụng ngoài thực phẩm là **suy rộng của nhóm** |
| Nhãn năng lượng | hàng điện / điện tử | 5★ +10 · 4★ +5 · 3★ 0 · 2★ −5 · 1★ −10 | **lựa chọn của nhóm** |

Mỗi điều chỉnh trả về `{ key, value, reason, source }`. Giá trị cụ thể của bảng nhãn, bảng vật liệu, bảng EPI được chép từ file của OFF vào `mappings.ts`, kèm đường dẫn commit nguồn.

### 5.4. Không tính điểm và độ tin cậy

- Không có `off_environmental_score` và không có `baseline_code` → `greenScore = null`, `insufficientDataReason = "Chưa xác định được ngành hàng"`.
- **Độ tin cậy:**
  - `high`: dùng điểm OFF có sẵn, hoặc điểm nền Agribalyse + sản phẩm `verified`.
  - `medium`: điểm nền thực phẩm nhưng chưa `verified`, hoặc mọi sản phẩm phi thực phẩm.
  - `low`: thiếu từ 2 trong 3 thông tin: bao bì, nhãn/chứng nhận, xuất xứ.

## 6. API

Lỗi: `{ "error": "<thông báo tiếng Việt>", "code": "<MÃ>" }` — tương thích với `frontend/src/services/api.ts` (đọc `.error` là chuỗi).

### 6.1. Quét và người dùng

| Endpoint | Auth | Mô tả |
|---|---|---|
| `POST /api/scan/barcode` | optional | Body `{ barcode, method }`, `method ∈ barcode_camera \| barcode_image \| barcode_manual` |
| `POST /api/scan/image` | optional | `501 NOT_IMPLEMENTED` |
| `GET /api/scans/me?limit=20&before=<ISO>` | required | Lịch sử, mới nhất trước, kèm tóm tắt sản phẩm |
| `GET /api/products/:id` | optional | Chi tiết + điểm tính lại theo dữ liệu hiện tại |
| `POST /api/product-requests` | required | Body `{ barcode, productName?, note? }` |

**Response quét / xem sản phẩm (200):**

```json
{
  "product": { "id": "…", "barcode": "…", "productName": "…", "brand": "…", "size": "…",
               "imageUrl": "…", "originCountry": "VN", "packagingMaterials": ["…"],
               "certifications": ["…"], "dataSource": "manual", "verified": true },
  "greenScore": {
    "score": 68, "grade": "B",
    "baseline": { "value": 61, "source": "Agribalyse 3.2 – EF 3.1 single score" },
    "adjustments": [{ "key": "packaging", "value": -4, "reason": "Chai PET trong", "source": "OFF fr_packaging_materials.csv" }],
    "confidence": "high",
    "methodVersion": "1.0"
  },
  "insufficientDataReason": null,
  "saved": true
}
```

`saved` chỉ có ở `POST /api/scan/barcode`.

**Mã lỗi:**

| HTTP | code | Khi nào |
|---|---|---|
| 400 | `INVALID_BARCODE` | Sai định dạng / checksum (A1) |
| 400 | `VALIDATION_ERROR` | Body / query sai |
| 401 | `UNAUTHORIZED` | Thiếu / sai token ở route bắt buộc đăng nhập |
| 403 | `FORBIDDEN` | Không phải admin |
| 404 | `PRODUCT_NOT_FOUND` | Không có trong DB lẫn OFF (A2) |
| 409 | `DUPLICATE_REQUEST` | Đã có yêu cầu PENDING cùng barcode |
| 429 | `RATE_LIMITED` | Vượt giới hạn |
| 501 | `NOT_IMPLEMENTED` | Quét ảnh |
| 503 | `LOOKUP_UNAVAILABLE` | OFF lỗi / timeout và DB không có (E1) |

### 6.2. Admin (`requireAuth` + `requireAdmin`: `profiles.role = 'admin'`)

| Endpoint | Mô tả |
|---|---|
| `GET /api/admin/products?q=&limit=&offset=` | Tìm theo tên (pg_trgm) hoặc barcode |
| `POST /api/admin/products` | Tạo (mặc định `verified=true`) |
| `PATCH /api/admin/products/:id` | Sửa, gồm `baseline_code`, `verified` |
| `DELETE /api/admin/products/:id` | Xóa |
| `GET /api/admin/product-requests?status=PENDING` | Danh sách yêu cầu |
| `PATCH /api/admin/product-requests/:id` | `{ status: "APPROVED" \| "REJECTED" }`, ghi `reviewed_by`, `reviewed_at` |

### 6.3. Hạ tầng

- `zod` kiểm tra body / query.
- `express-rate-limit`: `/api/scan/*` 30 lượt / phút / IP; `/api/product-requests` 10 lượt / giờ / người dùng.
- OFF: `User-Agent: GreenHabit/1.0 (<email nhóm>)` (cấu hình qua `OFF_USER_AGENT`), timeout 5s mỗi kho, chỉ lấy trường cần thiết qua `fields=`. Điểm OFF đọc từ `environmental_score_score`, dự phòng `ecoscore_score` (xác minh tên trường khi triển khai).
- Biến môi trường mới: `OFF_USER_AGENT` (bắt buộc), `VISION_PROVIDER` (không bắt buộc, đợt này bỏ qua).
- `/api/health` giữ nguyên để FE đánh thức backend trên Render.

## 7. VisionProvider (chuẩn bị cho đợt sau)

```ts
export interface VisionResult {
  isProduct: boolean
  visibleText: string[]
  brand: string | null
  name: string | null
  size: string | null
  packagingVisible: string[]
  labelsVisible: string[]
  confidence: number
}
export interface VisionProvider {
  readonly name: string
  analyze(image: Buffer, mimeType: string): Promise<VisionResult>
}
```

`vision/index.ts` trả `null` khi `VISION_PROVIDER` chưa cấu hình; route quét ảnh khi đó trả `501`.

## 8. AGENTS.md (thư mục gốc)

Nội dung: tổng quan monorepo; lệnh `dev / test / lint / build` cho từng gói; quy ước lớp và ranh giới ở mục 3; định dạng lỗi; thông báo người dùng bằng tiếng Việt; FE không truy cập trực tiếp bảng của chức năng quét; mọi hằng số trong `greenScore` phải có nguồn và đổi `methodVersion` khi sửa công thức; schema thay đổi bằng migration mới; chạy test + lint trước khi commit; liên kết tới use case, spec, plan.

## 9. Dữ liệu seed

- `category_baselines.sql`: các mã Agribalyse cần cho sản phẩm seed + các nhóm phi thực phẩm (PEFCR / Ecobalyse), mỗi dòng có `source`.
- `products.sql`: khoảng 30 sản phẩm phổ biến tại VN thuộc nhiều ngành hàng. **Barcode và thông tin do nhóm kiểm tra trên bao bì thật**; file chỉ có cấu trúc + hướng dẫn điền, không chứa barcode bịa.

## 10. Kiểm thử

Công cụ: `vitest` + `supertest`. Không gọi Supabase hay OFF thật trong `npm test`.

| Loại | Nội dung |
|---|---|
| Đơn vị `barcode` | EAN-8 / EAN-13 đúng và sai checksum, ký tự lạ, sai độ dài, khoảng trắng |
| Đơn vị `greenScore` | Công thức food / beverage tại vài giá trị x; chặn +25; bao bì tối thiểu −15; dầu cọ −10; EPI bị bỏ khi có bonus nhãn; ngưỡng hạng A+…F; thiếu điểm nền → null; độ tin cậy |
| Đối chiếu OFF | 2–3 sản phẩm thật: đưa dữ liệu đầu vào như OFF, điểm nền tính ra khớp với giá trị OFF công bố (fixture lưu trong repo) |
| Service `scanService` | Có trong DB; lấy từ OFF + cache; không thấy (A2); OFF timeout (E1); khách không ghi lịch sử |
| Route (supertest) | Các mã lỗi ở 6.1; `saved` đúng theo trạng thái đăng nhập; 409 yêu cầu trùng; 403 khi không phải admin |

Script thủ công `npm run check:off <barcode>` gọi OFF thật, in điểm OFF và điểm tự tính để so sánh.

## 11. Hạn chế đã biết (ghi vào báo cáo)

- Điểm nền thực phẩm theo bối cảnh sản xuất ở Pháp (Agribalyse); sản phẩm VN được ghép với loại gần nhất.
- Không có bonus vận chuyển cho người tiêu dùng VN ở v1.0.
- Quy đổi điểm nền phi thực phẩm và các mức điểm đánh dấu "lựa chọn của nhóm" chưa có nguồn chính thức.
- Bảng tỉ lệ tái chế EPR (NĐ 08/2022) chưa dùng trong công thức; mới là căn cứ pháp lý tham khảo, cần đối chiếu văn bản gốc và NĐ 05/2025.
