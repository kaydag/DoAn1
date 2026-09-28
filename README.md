# DoAn1

## 1. Công nghệ sử dụng

  Phần              Công nghệ
  ----------------- ------------------------------------------
  Frontend          React, Vite, TypeScript
  UI / CSS          Tailwind CSS
  Routing           React Router
  Backend           Node.js v24.21.0, Express.js, TypeScript
  Database          Supabase PostgreSQL
  Authentication    Supabase Auth
  Storage           Supabase Storage
  Linter            ESLint
  Package Manager   npm
  Version Control   Git, GitHub

## 2. Cấu trúc thư mục

``` text
DoAn1/
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/           # Hình ảnh, icon và tài nguyên
│       ├── components/       # Component giao diện dùng chung
│       ├── pages/            # Các trang của ứng dụng
│       ├── services/         # Gọi API Backend
│       ├── hooks/            # Custom React Hooks
│       ├── types/            # TypeScript types/interfaces
│       ├── App.tsx           # Component gốc
│       ├── App.css           # CSS riêng của App nếu cần
│       ├── index.css         # CSS toàn cục và Tailwind
│       └── main.tsx          # Điểm khởi chạy React
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── supabase.ts   # Cấu hình Supabase
│   │   ├── controllers/      # Xử lý request và response
│   │   ├── middleware/       # Middleware xác thực và xử lý request
│   │   ├── routes/
│   │   │   └── product.routes.ts
│   │   ├── services/         # Logic nghiệp vụ
│   │   ├── types/            # TypeScript types/interfaces
│   │   └── server.ts         # Khởi chạy Express server
│   ├── .env                  # Biến môi trường, không commit
│   ├── .gitignore
│   ├── package.json
│   ├── package-lock.json
│   └── tsconfig.json
│
├── .gitignore
└── README.md
```

> Các thư mục như `controllers/`, `middleware/`, `services/` có thể được
> tạo khi bắt đầu triển khai chức năng tương ứng. Cấu trúc trên là cấu
> trúc dự kiến, không nhất thiết mọi thư mục đều đã có trong repository.

## 3. Yêu cầu môi trường

-   Node.js v24.21.0
-   npm v11.11.0
-   Git
-   Visual Studio Code (hoặc IDE tương đương)
-   Tài khoản và project Supabase

Kiểm tra phiên bản:

``` bash
node -v
npm -v
git --version
```

## 4. Cài đặt dự án

### 4.1. Clone repository

``` bash
git clone <repository-url>
cd DoAn1
```

Thay `<repository-url>` bằng URL repository GitHub của dự án.

### 4.2. Cài đặt Frontend

``` bash
cd frontend
npm ci
```

Nếu repository chưa có `package-lock.json`, chạy `npm install` thay cho
`npm ci`.

### 4.3. Cài đặt Backend

Mở terminal tại thư mục gốc của dự án:

``` bash
cd backend
npm ci
```

Nếu repository chưa có `package-lock.json`, chạy `npm install`.

## 5. Cấu hình biến môi trường

Tạo file `.env` trong thư mục `backend/`:

``` env
PORT=3000
SUPABASE_URL=https://arwkletddlfzavitqaij.supabase.co
SUPABASE_ANON_KEY=your_supabase_publishable_key
```

Thay `your_supabase_publishable_key` bằng Publishable Key của project
Supabase.

Lưu ý: - Không commit file `.env` lên GitHub. - Không sử dụng
`service_role` key hoặc secret key trong Frontend. - Publishable Key có
thể được dùng trong ứng dụng, nhưng vẫn cần cấu hình Row Level Security
(RLS) và policy phù hợp trong Supabase. - Nếu Frontend kết nối trực tiếp
đến Supabase, sử dụng biến môi trường có tiền tố `VITE_`, ví dụ
`VITE_SUPABASE_URL` và `VITE_SUPABASE_PUBLISHABLE_KEY`. Không đặt các
biến này vào code cố định.

## 6. Chạy dự án local

Chạy Frontend và Backend ở hai terminal riêng biệt.

### 6.1. Frontend

``` bash
cd frontend
npm run dev
```

### 6.2. Backend

``` bash
cd backend
npm run dev
```

Mặc định Backend chạy tại:

`http://localhost:3000`

Kiểm tra Backend tại:

`http://localhost:3000/api/health`

Nếu server hoạt động, API sẽ trả về trạng thái thành công.

## 7. Scripts

Các lệnh dưới đây cần được khai báo trong `package.json` tương ứng.

### Frontend

  Lệnh                Mô tả
  ------------------- ---------------------------------------
  `npm run dev`       Khởi chạy Vite development server
  `npm run build`     Kiểm tra TypeScript và build ứng dụng
  `npm run lint`      Kiểm tra code bằng ESLint
  `npm run preview`   Chạy thử bản build

### Backend

  Lệnh              Mô tả
  ----------------- ----------------------------------------------------
  `npm run dev`     Khởi chạy API với `tsx watch`
  `npm run build`   Biên dịch TypeScript sang JavaScript trong `dist/`
  `npm run start`   Khởi chạy Backend từ bản build
  `npm run lint`    Kiểm tra code bằng ESLint

## 8. API

  -----------------------------------------------------------------------
  Method            Path              Mô tả             Xác thực
  ----------------- ----------------- ----------------- -----------------
  `GET`             `/api/health`     Kiểm tra trạng    Không
                                      thái Backend      

  `GET`             `/api/me`         Lấy thông tin     Cần token
                                      người dùng hiện   
                                      tại               

  `POST`            `/api/upload`     Upload file lên   Cần token
                                      Supabase Storage  
  -----------------------------------------------------------------------

> `/api/me` và `/api/upload` là các endpoint dự kiến nếu chưa được triển
> khai trong source code. Chỉ đánh dấu là hoàn thành sau khi route,
> middleware và xử lý tương ứng đã được cài đặt.

## 9. Kết nối Supabase

Supabase được sử dụng để quản lý:

-   **PostgreSQL:** Lưu trữ thông tin sản phẩm, người dùng và kết quả
    đánh giá.
-   **Auth:** Xác thực và quản lý tài khoản.
-   **Storage:** Lưu trữ hình ảnh sản phẩm và các tệp liên quan.

Thông tin kết nối được cấu hình thông qua biến môi trường trong
`backend/.env`.

## 10. Git Workflow

Tạo nhánh riêng khi phát triển chức năng:

``` bash
git checkout main
git pull origin main
git checkout -b feature/<feature-name>
```

Sau khi hoàn thành chức năng:

``` bash
git add .
git commit -m "feat: describe feature"
git push -u origin feature/<feature-name>
```

Sau đó tạo Pull Request để review và merge vào nhánh `main`.

Quy ước commit:

  Prefix        Mô tả
  ------------- ------------------------------------
  `feat:`       Thêm chức năng
  `fix:`        Sửa lỗi
  `docs:`       Cập nhật tài liệu
  `style:`      Chỉnh sửa định dạng hoặc giao diện
  `refactor:`   Tái cấu trúc code
  `test:`       Thêm hoặc chỉnh sửa kiểm thử
  `chore:`      Công việc cấu hình, bảo trì

## 11. Bảo mật và lưu ý

-   Không đưa `.env`, access token hoặc secret key lên repository.
-   Kiểm tra token đối với các API yêu cầu đăng nhập.
-   Kiểm tra loại file và dung lượng file trước khi upload.
-   Khi triển khai, chỉ cho phép các domain Frontend phù hợp trong cấu
    hình CORS.
-   Cấu hình RLS và policy trong Supabase để kiểm soát quyền truy cập dữ
    liệu.
-   Không xem Publishable Key là cơ chế phân quyền. Quyền truy cập dữ
    liệu cần được kiểm soát bằng RLS và xác thực.

