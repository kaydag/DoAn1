-- Điểm nền theo ngành hàng (spec mục 5.1, 5.2). Chạy sau migration 001.
--
-- Hướng dẫn bổ sung:
-- * food / beverage: code = 'agb:<Code AGB>' trong Agribalyse 3.2 Synthèse
--   (https://www.data.gouv.fr/datasets/agribalyse-synthese), ef_single_score = cột
--   "Score unique EF 3.1" (mPt/kg). Với sản phẩm lấy từ Open Food Facts, mã và điểm
--   có sẵn trong environmental_score_data.agribalyse (code, ef_total) — xem
--   `npm run check:off <barcode>`.
-- * nonfood: x = single score của sản phẩm đại diện PEFCR (JRC 2023, EUR 31414 EN, Bảng 14)
--   hoặc Ecobalyse (dệt may). baseline_score = 100 × (ln xmax − ln x) / (ln xmax − ln xmin)
--   trên tập các nhóm nonfood đã seed (lựa chọn của nhóm, v1.0). Ghi phép tính vào note.
--
-- Không điền số khi chưa đối chiếu với nguồn gốc.

-- Mẫu (bỏ comment và điền số thật):
-- insert into category_baselines (code, kind, name, ef_single_score, baseline_score, source, note) values
--   ('agb:<code>', 'food', '<tên>', <mPt/kg>, null, 'Agribalyse 3.2 – EF 3.1 single score', null),
--   ('pefcr:<nhom>', 'nonfood', '<tên>', null, <0–100>, 'JRC 2023 EUR 31414 EN, Table 14', 'x = … ; xmin = … ; xmax = …')
-- on conflict (code) do update set
--   kind = excluded.kind, name = excluded.name, ef_single_score = excluded.ef_single_score,
--   baseline_score = excluded.baseline_score, source = excluded.source, note = excluded.note;

-- Dòng thật đầu tiên: lấy từ Open Food Facts (ecoscore_data.agribalyse) ngày 2026-12-20 bằng
-- `npm run check:off <barcode>`. ef_single_score là ef_total OFF dùng; phiên bản Agribalyse do OFF quyết định
-- (cần đối chiếu lại với file Agribalyse 3.2 Synthèse). Cũng là dữ liệu của tests/fixtures/off.
insert into category_baselines (code, kind, name, ef_single_score, baseline_score, source, note) values
  ('agb:31032', 'food', 'Agribalyse 31032 (tham chiếu: Nutella, 3017620422003)', 0.7, null,
   'Agribalyse qua Open Food Facts ecoscore_data.agribalyse (truy xuất 2026-12-20)', null),
  ('agb:24036', 'food', 'Agribalyse 24036 (tham chiếu: Prince, 7622210449283)', 0.502, null,
   'Agribalyse qua Open Food Facts ecoscore_data.agribalyse (truy xuất 2026-12-20)', null),
  ('agb:12001', 'food', 'Agribalyse 12001 (tham chiếu: Jockey 3% mg, 3033490506629)', 0.497, null,
   'Agribalyse qua Open Food Facts ecoscore_data.agribalyse (truy xuất 2026-12-20)', null),
  ('agb:2011', 'beverage', 'Agribalyse 2011 (tham chiếu: Jaouda Press Up cam, 6111266962910)', 0.115, null,
   'Agribalyse qua Open Food Facts ecoscore_data.agribalyse (truy xuất 2026-12-20)', null)
on conflict (code) do update set
  kind = excluded.kind, name = excluded.name, ef_single_score = excluded.ef_single_score,
  baseline_score = excluded.baseline_score, source = excluded.source, note = excluded.note;
