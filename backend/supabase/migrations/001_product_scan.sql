-- Chức năng quét và đánh giá sản phẩm (spec mục 4)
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
