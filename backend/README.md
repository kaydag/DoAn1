```mermaid

erDiagram
    PRODUCT {
        uuid product_id PK
        string product_name
        string barcode
        string description
        string evaluation_result
        string data_source
    }

    RESOURCE {
        uuid resource_id PK
        string title
        string description
        string content_url
        string resource_type
        datetime published_at
        string status
    }

    TOPIC {
        uuid topic_id PK
        string title
        string description
        int display_order
    }

    LESSON {
        uuid lesson_id PK
        uuid topic_id FK
        string title
        string content
        int display_order
        string status
    }

    GREEN_ACTION {
        uuid action_id PK
        string title
        string description
        string instructions
        string additional_info
        int points
        string status
    }

    GREEN_ACTION_CONTENT {
        uuid link_id PK
        uuid action_id FK
        uuid lesson_id FK
        uuid resource_id FK
    }

    QUESTION_OPTION {
        uuid option_id PK
        uuid question_id FK
        string option_text
    }

    QUESTION {
        uuid question_id PK
        uuid quiz_id FK
        string question_text
        uuid correct_option_id FK
    }

    QUIZ {
        uuid quiz_id PK
        string title
        string description
        string status
    }

    MINI_GAME {
        uuid minigame_id PK
        string title
        string description
        string content
        string status
    }

    USER {
        uuid user_id PK
        string display_name
        string email
        string role
        datetime created_at
    }

    USER_GREEN_ACTION {
        uuid record_id PK
        uuid user_id FK
        uuid action_id FK
        int points_awarded
        string status
        datetime recorded_at
    }

    QUIZ_ATTEMPT {
        uuid attempt_id PK
        uuid user_id FK
        uuid quiz_id FK
        float score
        string status
        datetime submitted_at
    }

    MINI_GAME_RESULT {
        uuid result_id PK
        uuid user_id FK
        uuid minigame_id FK
        float score
        datetime completed_at
    }

    ACTION_SUGGESTION {
        uuid suggestion_id PK
        uuid user_id FK
        uuid reviewed_by FK
        string title
        string description
        string status
        datetime created_at
        datetime reviewed_at
    }

    LEARNING_PROGRESS {
        uuid progress_id PK
        uuid user_id FK
        uuid lesson_id FK
        string status
        datetime completed_at
    }

    LESSON_PREREQUISITE {
        uuid lesson_id PK, FK
        uuid prerequisite_lesson_id PK, FK
    }

    QUIZ_ANSWER {
        uuid answer_id PK
        uuid attempt_id FK
        uuid question_id FK
        uuid selected_option_id FK
    }

    TOPIC ||--o{ LESSON : contains

    LESSON ||--o{ LESSON_PREREQUISITE : has_prerequisites
    LESSON ||--o{ LESSON_PREREQUISITE : is_prerequisite

    USER ||--o{ LEARNING_PROGRESS : tracks
    LESSON ||--o{ LEARNING_PROGRESS : has_progress

    QUIZ ||--o{ QUESTION : contains
    QUESTION ||--o{ QUESTION_OPTION : has_options
    QUESTION_OPTION o|--o{ QUESTION : is_correct_option

    USER ||--o{ QUIZ_ATTEMPT : makes
    QUIZ ||--o{ QUIZ_ATTEMPT : receives

    QUIZ_ATTEMPT ||--o{ QUIZ_ANSWER : contains
    QUESTION ||--o{ QUIZ_ANSWER : answered_in
    QUESTION_OPTION ||--o{ QUIZ_ANSWER : selected_option

    USER ||--o{ MINI_GAME_RESULT : earns
    MINI_GAME ||--o{ MINI_GAME_RESULT : records

    USER ||--o{ USER_GREEN_ACTION : records
    GREEN_ACTION ||--o{ USER_GREEN_ACTION : references

    GREEN_ACTION ||--o{ GREEN_ACTION_CONTENT : links
    LESSON o|--o{ GREEN_ACTION_CONTENT : references
    RESOURCE o|--o{ GREEN_ACTION_CONTENT : references

    USER ||--o{ ACTION_SUGGESTION : submits
    USER o|--o{ ACTION_SUGGESTION : reviews
```


## Chức năng quét và đánh giá sản phẩm

Chi tiết: `docs/superpowers/specs/2026-12-20-product-scan-backend-design.md`.

### Cài đặt

1. Thêm vào `backend/.env` (xem `.env.example`): `OFF_USER_AGENT=GreenHabit/1.0 (<email nhóm>)` — bắt buộc.
2. Trong Supabase SQL Editor, chạy lần lượt:
   - `supabase/migrations/001_product_scan.sql`
   - `supabase/seed/category_baselines.sql`
   - `supabase/seed/products.sql` (sau khi nhóm điền dữ liệu thật)
3. `npm run dev`, kiểm tra `curl localhost:4000/api/health`.

### Endpoint

| Method | Path | Auth |
|---|---|---|
| POST | `/api/scan/barcode` `{ barcode, method }` | tùy chọn (khách không lưu lịch sử) |
| POST | `/api/scan/image` | tùy chọn — hiện trả 501 |
| GET | `/api/products/:id` | tùy chọn |
| GET | `/api/scans/me?limit=&before=` | bắt buộc |
| POST | `/api/product-requests` `{ barcode, productName?, note? }` | bắt buộc |
| GET/POST/PATCH/DELETE | `/api/admin/products` | admin |
| GET/PATCH | `/api/admin/product-requests` | admin |

Lỗi: `{ "error": "...", "code": "INVALID_BARCODE | PRODUCT_NOT_FOUND | LOOKUP_UNAVAILABLE | ..." }`.
