// Bảng tra cho chỉ số xanh. Số liệu chép từ openfoodfacts-server,
// commit e0e9688a7860efd23a30359b51593c8546d16b1b:
// https://github.com/openfoodfacts/openfoodfacts-server/tree/e0e9688a7860efd23a30359b51593c8546d16b1b

const OFF_SOURCE = 'openfoodfacts-server@e0e9688'

export const PACKAGING_SOURCE = `${OFF_SOURCE} external-data/environmental_score/data/fr_packaging_materials.csv`
export const LABELS_SOURCE = `${OFF_SOURCE} lib/ProductOpener/EnvironmentalScore.pm (production_system_labels)`
export const EPI_SOURCE = `${OFF_SOURCE} external-data/environmental_score/data/fr_countries.csv`
export const PALM_OIL_SOURCE = `${OFF_SOURCE} lib/ProductOpener/EnvironmentalScore.pm (threatened_species)`
export const TEAM_SOURCE = 'Green Habit team (v1.0)'

// Điểm vật liệu bao bì (cột "Score" của fr_packaging_materials.csv). File OFF đặt tên theo tiếng Pháp
// và ghép thêm hình dạng bao bì; ở v1.0 nhóm bỏ qua hình dạng và gán tag OFF → dòng vật liệu tương ứng
// (lựa chọn của nhóm). Ví dụ tag PET không phân biệt chai → dùng dòng "PET" (21).
export const PACKAGING_MATERIAL_SCORES: Record<string, number> = {
  'en:steel': 76, // Acier
  'en:aluminium': 36, // Aluminium (léger < 60mm) — chọn mức thấp vì không biết kích thước
  'en:glass': 81, // Verre
  'en:tetra-pak': 62, // Brique (type Tetra Pak) standard
  'en:multilayer-composite': 0, // Multicouches
  'en:cardboard': 92, // Carton standard
  'en:paper': 92, // Papier standard
  'en:corrugated-cardboard': 92, // Carton standard
  'en:wood': 50, // Bois
  'en:cork': 50, // Liège
  'en:wax': 25, // Cire
  'en:ceramic': 0, // Céramique
  'en:pet-1-polyethylene-terephthalate': 21, // PET
  'en:polyethylene-terephthalate': 21, // PET
  'en:rpet-recycled-polyethylene-terephthalate': 100, // Bouteille 100% rPET transparente
  'en:hdpe-2-high-density-polyethylene': 21, // PEHD
  'en:high-density-polyethylene': 21, // PEHD
  'en:pvc-3-polyvinyl-chloride': 0, // PVC
  'en:polyvinyl-chloride': 0, // PVC
  'en:ldpe-4-low-density-polyethylene': 21, // PEBD
  'en:low-density-polyethylene': 21, // PEBD
  'en:pp-5-polypropylene': 21, // PP
  'en:polypropylene': 21, // PP
  'en:pla-polylactic-acid': 25, // PLA
  'en:ps-6-polystyrene': 0, // PS
  'en:polystyrene': 0, // PS
  'en:plastic': 0, // Autre plastique
}

// Điểm cộng nhãn sản xuất (production_system_labels). OFF cộng dồn rồi chặn ở 20.
export const LABEL_BONUSES: Record<string, number> = {
  'fr:nature-et-progres': 20,
  'fr:bio-coherence': 20,
  'en:demeter': 20,
  'fr:ab-agriculture-biologique': 15,
  'en:eu-organic': 15,
  'en:sustainable-fishing-method': 15,
  'fr:haute-valeur-environnementale': 10,
  'en:utz-certified': 10,
  'en:rainforest-alliance': 10,
  'en:fairtrade-international': 10,
  'fr:bleu-blanc-coeur': 10,
  'fr:label-rouge': 10,
  'en:sustainable-seafood-msc': 10,
  'en:responsible-aquaculture-asc': 10,
  // Nhãn sinh thái loại I (ISO 14024) — mức +15 là lựa chọn của nhóm (v1.0)
  'vn:nhan-sinh-thai-viet-nam': 15,
  'en:eu-ecolabel': 15,
  'sg:singapore-green-label': 15,
  'th:thai-green-label': 15,
}
export const TEAM_LABELS = new Set([
  'vn:nhan-sinh-thai-viet-nam',
  'en:eu-ecolabel',
  'sg:singapore-green-label',
  'th:thai-green-label',
])
export const MAX_LABEL_BONUS = 20

// Điểm chính sách môi trường quốc gia (cột "Score Politique environnementale"), theo mã ISO alpha-2.
// Chỉ chép các nước thường gặp; nước khác → coi như không rõ.
export const COUNTRY_EPI: Record<string, number> = {
  VN: 50, TH: 0, CN: 0, JP: 79, KR: 55, TW: 29, MY: 4, ID: 0, SG: 32, PH: 0, IN: 0, LA: 0, KH: 0,
  US: 63, CA: 68, BR: 13, AU: 79, NZ: 69,
  FR: 93, DE: 85, IT: 68, ES: 77, NL: 80, BE: 74, GB: 97, CH: 97, DK: 100, SE: 89, NO: 87, PL: 40, IE: 73, AT: 92,
}

// Nhãn năng lượng Việt Nam (1–5 sao) — lựa chọn của nhóm (v1.0)
export const ENERGY_LABEL_BONUS: Record<number, number> = { 5: 10, 4: 5, 3: 0, 2: -5, 1: -10 }

export const PALM_OIL_MALUS = -10
export const MIN_PACKAGING_ADJUSTMENT = -15

// Tên hiển thị tiếng Anh cho lý do điều chỉnh
export const MATERIAL_NAMES_EN: Record<string, string> = {
  'en:steel': 'steel', 'en:aluminium': 'aluminum', 'en:glass': 'glass', 'en:tetra-pak': 'multilayer carton',
  'en:multilayer-composite': 'multilayer composite', 'en:cardboard': 'cardboard', 'en:paper': 'paper',
  'en:corrugated-cardboard': 'corrugated cardboard', 'en:wood': 'wood', 'en:cork': 'cork', 'en:wax': 'wax',
  'en:ceramic': 'ceramic', 'en:plastic': 'other plastic',
}
