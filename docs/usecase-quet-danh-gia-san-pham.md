# Use case: Quét và đánh giá sản phẩm

> Trạng thái: Đã thống nhất luồng use case và kiến trúc. Các mục còn mở nằm ở mục 9.
>
> Tài liệu liên quan: `docs/design-draft.md` (mục *Quét sản phẩm*), ERD trong `backend/README.md` (bảng `PRODUCT`).

## 1. Đặc tả use case

| Mục | Nội dung |
|---|---|
| **Tên** | Quét và đánh giá sản phẩm |
| **Mô tả** | Người dùng quét hình ảnh hoặc mã Barcode của sản phẩm để nhận diện, tra cứu thông tin và đánh giá mức độ thân thiện với môi trường dựa trên các tiêu chí xanh. Kết quả được hiển thị dưới dạng chỉ số xanh cùng thông tin liên quan đến sản phẩm. |
| **Mục đích** | Hỗ trợ người dùng đưa ra quyết định tiêu dùng có ý thức về môi trường. |
| **Tác nhân** | Người dùng (khách hoặc đã đăng nhập). Khách vẫn quét và xem được kết quả nhưng không được lưu lịch sử. |
| **Tác nhân phụ** | Cơ sở dữ liệu sản phẩm nội bộ, Open Food Facts, dịch vụ AI nhận diện hình ảnh. |
| **Tiền điều kiện** | Người dùng có ít nhất một trong các đầu vào: thiết bị có camera, ảnh sản phẩm / ảnh mã Barcode để tải lên, hoặc biết dãy số Barcode để nhập thủ công. |
| **Hậu điều kiện** | Kết quả đánh giá được hiển thị. Nếu người dùng đã đăng nhập, kết quả được lưu vào lịch sử quét. |

## 2. Luồng chính

| Bước | Tác nhân | Hành động |
|---|---|---|
| 1 | Người dùng | Chọn chức năng quét và đánh giá sản phẩm. |
| 2 | Hệ thống | Hiển thị các phương thức: **Barcode** và **Hình ảnh sản phẩm** (xem mục 2.1). |
| 3 | Người dùng | Chọn phương thức và cách nhập tương ứng. |
| 4 | Người dùng | Cung cấp đầu vào: quét mã bằng camera, tải ảnh mã Barcode lên, nhập dãy số Barcode, hoặc chụp/tải ảnh sản phẩm lên. |
| 5 | Hệ thống | Kiểm tra đầu vào (xem mục 4.1) và xử lý hình ảnh hoặc mã Barcode. |
| 6 | Hệ thống | Nhận diện sản phẩm và tra cứu thông tin trong cơ sở dữ liệu (xem mục 3). |
| 7 | Hệ thống | Phân tích thông tin môi trường và tính chỉ số xanh (xem mục 5). |
| 8 | Hệ thống | Hiển thị thông tin sản phẩm, chỉ số xanh (điểm và hạng A+ → F theo thang của Open Food Facts), điểm chi tiết từng tiêu chí và độ tin cậy kết quả. |
| 9 | Người dùng | Xem kết quả đánh giá. |
| 10 | Hệ thống | Nếu người dùng đã đăng nhập: lưu lượt quét vào lịch sử. |

### 2.1. Phương thức và cách nhập

| Phương thức | Cách nhập | Điều kiện hiển thị | Xử lý |
|---|---|---|---|
| **Barcode** | Quét bằng camera | Chỉ hiển thị khi thiết bị có camera và trình duyệt hỗ trợ | Đọc mã trực tiếp từ luồng camera. |
| | Tải ảnh mã Barcode lên | Luôn hiển thị | Đọc mã từ ảnh ngay trên trình duyệt. |
| | Nhập dãy số Barcode | Luôn hiển thị | Người dùng gõ dãy số (EAN-13 / EAN-8); kiểm tra checksum trước khi tra cứu. |
| **Hình ảnh sản phẩm** | Chụp ảnh | Chỉ hiển thị khi thiết bị có camera | Nhận diện bằng AI (mục 3.3). |
| | Tải ảnh lên | Luôn hiển thị | Nhận diện bằng AI (mục 3.3). |

Cả ba cách nhập của phương thức Barcode đều quy về **một dãy số Barcode** rồi đi chung một luồng tra cứu (mục 3.2). Nếu ảnh sản phẩm tải lên có chứa barcode, hệ thống cũng tự chuyển sang luồng Barcode vì độ chính xác cao hơn.

## 3. Luồng nhận diện chi tiết

### 3.1. Tổng quan

```mermaid
flowchart TD
    Start([Người dùng chọn phương thức]) --> M{Phương thức?}

    M -->|Barcode| BM{Cách nhập?}
    BM -->|Camera| B1[Đọc mã từ camera<br/>ổn định qua 2–3 khung hình]
    BM -->|Tải ảnh mã| B2[Đọc mã từ ảnh]
    BM -->|Nhập tay| B3[Người dùng gõ dãy số]
    B1 --> BC
    B2 -->|Không đọc được| A1[[A1: Không nhận diện được]]
    B2 -->|Đọc được| BC
    B3 --> BC{Checksum EAN<br/>hợp lệ?}
    BC -->|Không| A1
    BC -->|Có| L

    M -->|Hình ảnh sản phẩm| I1[Chụp / tải ảnh sản phẩm]
    I1 --> I2{Ảnh hợp lệ?<br/>định dạng, dung lượng,<br/>độ phân giải, độ nét}
    I2 -->|Không| A3[[A3: Hình ảnh không hợp lệ]]
    I2 -->|Có| I3{Đọc được barcode<br/>trong ảnh?}
    I3 -->|Có| L
    I3 -->|Không| I4[AI nhận diện ảnh<br/>trả về JSON có cấu trúc]
    I4 --> I5{is_product?}
    I5 -->|Không| A3
    I5 -->|Có| I6[Khớp gần đúng với DB<br/>theo tên, thương hiệu, dung tích]
    I6 --> I7{Mức khớp?}
    I7 -->|Cao| S
    I7 -->|Trung bình| A4[[A4: Người dùng chọn<br/>trong 2–3 gợi ý]]
    I7 -->|Thấp| A1
    A4 --> S

    L[Tra DB nội bộ theo barcode] --> L1{Có?}
    L1 -->|Có| S
    L1 -->|Không| L2[Tra Open Food Facts]
    L2 --> L3{Có?}
    L3 -->|Có| L4[Lưu cache vào DB<br/>đánh dấu chưa kiểm chứng] --> S
    L3 -->|Không| A2[[A2: Chưa có dữ liệu sản phẩm]]

    S[Tính chỉ số xanh] --> R([Hiển thị kết quả<br/>+ lưu lịch sử nếu đã đăng nhập])
```

### 3.2. Quét Barcode

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant FE as Frontend
    participant BE as Backend
    participant DB as Supabase DB
    participant OFF as Open Food Facts

    alt Quét bằng camera
        U->>FE: Đưa mã vào khung camera
        FE->>FE: Đọc mã, xác nhận qua 2–3 khung hình
    else Tải ảnh mã Barcode
        U->>FE: Tải ảnh lên
        FE->>FE: Đọc mã từ ảnh
    else Nhập tay
        U->>FE: Gõ dãy số Barcode
    end
    FE->>FE: Kiểm tra checksum EAN (sai → A1)
    FE->>BE: Gửi mã barcode (kèm token nếu đã đăng nhập)
    BE->>DB: Tìm sản phẩm theo barcode
    alt Có trong DB
        DB-->>BE: Thông tin sản phẩm
    else Không có trong DB
        BE->>OFF: Tra cứu barcode
        alt OFF có dữ liệu
            OFF-->>BE: Thông tin sản phẩm
            BE->>DB: Lưu cache (verified = false)
        else OFF không có
            BE-->>FE: Không tìm thấy (A2)
        end
    end
    BE->>BE: Tính chỉ số xanh
    opt Người dùng đã đăng nhập
        BE->>DB: Lưu lượt quét vào lịch sử
    end
    BE-->>FE: Sản phẩm + chỉ số xanh + chi tiết
    FE-->>U: Hiển thị kết quả
```

### 3.3. Quét hình ảnh

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant FE as Frontend
    participant BE as Backend
    participant AI as Dịch vụ AI vision
    participant DB as Supabase DB

    U->>FE: Chụp / tải ảnh
    FE->>FE: Kiểm tra định dạng, độ phân giải, độ nét
    FE->>FE: Thử đọc barcode trong ảnh
    alt Đọc được barcode
        FE->>BE: Chuyển sang luồng Barcode (3.2)
    else Không có barcode
        FE->>FE: Resize ảnh (~1024px)
        FE->>BE: Gửi ảnh
        BE->>AI: Ảnh + prompt + JSON schema
        AI-->>BE: is_product, visible_text, brand, name, size, packaging, labels, confidence
        alt is_product = false
            BE-->>FE: Ảnh không hợp lệ (A3)
        else Là sản phẩm
            BE->>DB: Khớp gần đúng (pg_trgm) theo tên, thương hiệu, dung tích
            alt Khớp cao
                BE->>BE: Tính chỉ số xanh
                BE-->>FE: Kết quả
            else Khớp trung bình
                BE-->>FE: 2–3 gợi ý (A4)
                U->>FE: Chọn sản phẩm đúng
            else Khớp thấp
                BE-->>FE: Không nhận diện được (A1)
            end
        end
    end
    FE-->>U: Hiển thị kết quả
```

## 4. Luồng thay thế và ngoại lệ

| Mã | Điều kiện kích hoạt | Xử lý của hệ thống |
|---|---|---|
| **A1** | Không đọc được barcode (từ camera hoặc ảnh), dãy số nhập sai checksum, hoặc ảnh sản phẩm khớp DB ở mức thấp | Thông báo không nhận diện được; cho phép **quét lại**, **tải ảnh khác** hoặc **nhập dãy số Barcode thủ công**. |
| **A2** | Barcode hợp lệ nhưng không có trong DB nội bộ lẫn Open Food Facts | Thông báo chưa có dữ liệu đánh giá; cho phép **gửi yêu cầu bổ sung** (mã, tên, ảnh, ghi chú). Yêu cầu ở trạng thái `PENDING` chờ admin duyệt. **Không hiển thị điểm ước tính.** Gửi yêu cầu bổ sung chỉ dành cho người dùng đã đăng nhập; khách được gợi ý đăng nhập. |
| **A3** | Ảnh sai định dạng (chỉ nhận JPG/PNG/WEBP), quá 5MB, quá nhỏ, quá mờ, hoặc AI xác định không phải sản phẩm | Thông báo lý do cụ thể; yêu cầu chụp hoặc tải lên ảnh khác. |
| **A4** *(bổ sung)* | Ảnh khớp DB ở mức trung bình | Hiển thị 2–3 sản phẩm gợi ý để người dùng chọn; nếu không có sản phẩm đúng thì chuyển sang A1/A2. |
| **E1** *(bổ sung)* | Dịch vụ AI hoặc Open Food Facts lỗi / quá thời gian | Thông báo tạm thời không nhận diện được bằng ảnh; gợi ý quét barcode hoặc nhập thủ công. |
| **E2** *(bổ sung)* | Thiết bị không có camera hoặc người dùng không cấp quyền camera | Ẩn / vô hiệu hóa cách nhập bằng camera, hướng dẫn cấp quyền nếu cần; vẫn cho phép tải ảnh lên hoặc nhập dãy số Barcode. |

### 4.1. Kiểm tra đầu vào

- **Barcode:** kiểm tra checksum EAN-13 / EAN-8; chỉ chấp nhận khi 2–3 khung hình liên tiếp cho cùng một mã.
- **Ảnh:** định dạng JPG/PNG/WEBP, dung lượng ≤ 5MB, cạnh ngắn ≥ 480px, độ nét đạt ngưỡng (phương sai Laplacian). Kiểm tra phía trình duyệt trước để không tốn lượt gọi AI.

## 5. Chỉ số xanh

Chi tiết công thức, nguồn trích dẫn và hạn chế: xem `docs/superpowers/specs/2026-12-20-product-scan-backend-design.md`, mục 5.

### 5.1. Tóm tắt phương pháp

**Chỉ số xanh = Điểm nền theo ngành hàng + Các điều chỉnh** (tổng điều chỉnh dương tối đa +25).

| Thành phần | Căn cứ |
|---|---|
| Điểm nền thực phẩm / đồ uống | Điểm PEF tổng hợp (EF 3.1, JRC) của Agribalyse 3.2, quy đổi bằng công thức log của Green-Score (Open Food Facts). Nếu OFF đã có Green-Score của sản phẩm thì dùng nguyên điểm đó. |
| Điểm nền phi thực phẩm | Điểm PEF của sản phẩm đại diện PEFCR (JRC 2023) hoặc Ecobalyse (dệt may), quy đổi về 0–100 (lựa chọn của nhóm). |
| Điều chỉnh | Nhãn sinh thái / sản xuất bền vững, chính sách môi trường quốc gia, bao bì, dầu cọ không RSPO (theo Green-Score); Nhãn sinh thái VN và nhãn loại I khác, nhãn năng lượng (bổ sung cho bối cảnh VN). |

**Hạng (thang Open Food Facts):** A+ (≥ 90) · A (≥ 75) · B (≥ 60) · C (≥ 45) · D (≥ 30) · E (≥ 15) · F (< 15).

### 5.2. Quy tắc

- Chỉ số xanh **chỉ được tính từ dữ liệu trong DB hoặc Open Food Facts**, không lấy dữ liệu môi trường do AI tự suy ra.
- Không xác định được ngành hàng (không có điểm nền) → **không hiển thị điểm** (kể cả điểm ước tính), chỉ hiển thị thông tin sản phẩm.
- **Độ tin cậy kết quả** (Cao / Trung bình / Thấp) dựa trên nguồn điểm nền, trạng thái `verified` và mức đầy đủ của thông tin bao bì, chứng nhận, xuất xứ.
- Luôn hiển thị **điểm nền và từng điều chỉnh kèm lý do và nguồn**.
- Mọi con số không có nguồn chính thức được đánh dấu là **lựa chọn của nhóm** và nêu trong báo cáo.

## 6. Nguồn dữ liệu

| Thứ tự | Nguồn | Vai trò |
|---|---|---|
| 1 | DB sản phẩm nội bộ (Supabase) | Nguồn chính. Seed ban đầu 50–200 sản phẩm phổ biến tại Việt Nam, nhóm kiểm tra trực tiếp trên bao bì thật. |
| 2 | Open Food Facts / Open Beauty Facts / Open Products Facts | Nguồn phụ khi DB chưa có. Kết quả được cache vào DB với `data_source = 'openfoodfacts'`, `verified = false`. |
| 3 | Yêu cầu bổ sung từ người dùng (A2) | Mở rộng DB theo thời gian; admin duyệt trước khi dùng chính thức. |

## 7. Yêu cầu chất lượng

### 7.1. Nguyên tắc

1. **AI chỉ nhận diện, DB mới quyết định kết quả.** Đầu ra của AI chỉ dùng để tìm sản phẩm trong DB.
2. **Không chắc thì hỏi lại người dùng** (A4) thay vì hiển thị kết quả có thể sai.
3. **Đo lường bằng bộ test**, không đánh giá cảm tính.

### 7.2. Bộ test và chỉ tiêu

Bộ test gồm 150–200 ảnh chụp thật của các sản phẩm đã seed, đủ góc chụp, điều kiện ánh sáng, có ảnh mờ và ảnh không phải sản phẩm.

| Chỉ số | Mục tiêu |
|---|---|
| Top-1 accuracy | ≥ 90% |
| Top-3 accuracy | ≥ 97% |
| **Nhận sai nhưng hiển thị luôn** | **≤ 2%** |
| Phát hiện đúng ảnh không phải sản phẩm | ≥ 95% |
| Thời gian phản hồi | ≤ 3 giây |
| Chi phí mỗi lượt quét ảnh | Ghi nhận để đưa vào báo cáo |

Bộ test dùng để chọn model AI (so sánh model nhỏ và model lớn) và chạy lại mỗi khi thay đổi prompt hoặc ngưỡng khớp.

### 7.3. Cải thiện sau triển khai

- Nút **"Kết quả sai?"** trên trang kết quả; phản hồi được lưu để admin sửa dữ liệu và bổ sung vào bộ test.
- Ghi log mỗi lượt quét: phương thức, mức khớp, sản phẩm được chọn.

## 8. Kiến trúc

Mọi thao tác của chức năng quét đều đi theo đường **Frontend → Backend (Express) → Supabase**. Frontend **không** gọi trực tiếp Supabase cho chức năng này.

```mermaid
flowchart LR
    FE[Frontend<br/>React] -->|"api() + token (nếu có)"| BE[Backend<br/>Express]
    BE -->|service role| DB[(Supabase<br/>DB + Storage)]
    BE --> OFF[Open Food Facts]
    BE --> AI[Dịch vụ AI vision]
```

| Lý do | Giải thích |
|---|---|
| Bảo mật | API key AI và service-role key chỉ nằm ở backend. |
| Logic tập trung | Kiểm tra đầu vào, tra cứu, cache Open Food Facts, tính điểm, lưu lịch sử nằm một chỗ, dễ test bằng bộ test ở mục 7.2. |
| Kiểm soát tải và chi phí | Rate limit theo IP / người dùng cho quét ảnh; cache kết quả tra cứu barcode. |
| Không phụ thuộc RLS phức tạp | Quyền được kiểm tra trong middleware (`optionalAuth`, `requireAuth`, kiểm tra admin). |

**Phân quyền theo trạng thái đăng nhập:**

| Thao tác | Khách | Đã đăng nhập | Admin |
|---|---|---|---|
| Quét và xem kết quả | ✅ | ✅ | ✅ |
| Lưu và xem lịch sử quét | ❌ | ✅ | ✅ |
| Gửi yêu cầu bổ sung (A2) | ❌ (gợi ý đăng nhập) | ✅ | ✅ |
| Quản lý sản phẩm, duyệt yêu cầu | ❌ | ❌ | ✅ |

**Lưu ý vận hành:** backend trên gói miễn phí của Render bị "ngủ" sau một thời gian không dùng; frontend gọi `/api/health` ngay khi mở trang quét để đánh thức trước.

## 9. Quyết định đã chốt và vấn đề còn mở

| # | Vấn đề | Quyết định |
|---|---|---|
| 1 | Khách chưa đăng nhập có được quét không? | **Có.** Khách quét và xem kết quả, không lưu lịch sử. Route `/scanner` cần đưa ra ngoài `ProtectedRoute`. |
| 2 | Có hiển thị điểm ước tính cho sản phẩm chưa có trong DB không? | **Không.** |
| 3 | Khi không nhận diện được, người dùng nhập gì? | **Chỉ nhập dãy số Barcode.** |
| 4 | Frontend gọi Supabase trực tiếp hay qua backend? | **Qua backend** cho toàn bộ chức năng quét (mục 8). |
| 5 | Model AI sử dụng | *Còn mở* — quyết định sau khi chạy bộ test (mục 7.2). |
| 6 | Trọng số chỉ số xanh có cho admin chỉnh trên giao diện không? | *Còn mở* — đề xuất cố định trong code ở phiên bản đầu. |
