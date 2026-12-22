import { config } from '../config.js'
import { AppError } from '../errors.js'
import type { CategoryBaseline, NewProduct } from '../types/product.js'

// Tra cứu song song 3 kho của Open Food Facts (thực phẩm, mỹ phẩm, sản phẩm khác)
const HOSTS = [
  'https://world.openfoodfacts.org',
  'https://world.openbeautyfacts.org',
  'https://world.openproductsfacts.org',
]
const TIMEOUT_MS = 5000
const FIELDS = [
  'code', 'product_name', 'product_name_vi', 'product_name_en', 'brands', 'quantity', 'image_front_url',
  'packaging_materials_tags', 'labels_tags', 'origins_tags', 'ingredients_analysis_tags',
  'environmental_score_score', 'ecoscore_score', 'environmental_score_data', 'ecoscore_data',
].join(',')

// Tag xuất xứ của OFF → ISO alpha-2 (các nước thường gặp)
const ORIGIN_TAG_TO_ISO: Record<string, string> = {
  'en:vietnam': 'VN', 'en:thailand': 'TH', 'en:china': 'CN', 'en:japan': 'JP', 'en:south-korea': 'KR',
  'en:taiwan': 'TW', 'en:malaysia': 'MY', 'en:indonesia': 'ID', 'en:singapore': 'SG', 'en:philippines': 'PH',
  'en:india': 'IN', 'en:laos': 'LA', 'en:cambodia': 'KH', 'en:united-states': 'US', 'en:canada': 'CA',
  'en:brazil': 'BR', 'en:australia': 'AU', 'en:new-zealand': 'NZ', 'en:france': 'FR', 'en:germany': 'DE',
  'en:italy': 'IT', 'en:spain': 'ES', 'en:netherlands': 'NL', 'en:belgium': 'BE', 'en:united-kingdom': 'GB',
  'en:switzerland': 'CH', 'en:denmark': 'DK', 'en:sweden': 'SE', 'en:norway': 'NO', 'en:poland': 'PL',
  'en:ireland': 'IE', 'en:austria': 'AT',
}
const RSPO_TAG = 'en:roundtable-on-sustainable-palm-oil'

export type OffLookup = { found: true; product: NewProduct } | { found: false }

type Json = Record<string, unknown>
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)
const tags = (v: unknown) => (Array.isArray(v) ? v.filter((t): t is string => typeof t === 'string') : [])
const num = (v: unknown) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v))

export function offToProduct(barcode: string, off: Json): NewProduct {
  const analysis = tags(off.ingredients_analysis_tags)
  const labels = tags(off.labels_tags)
  const scoreData = (off.environmental_score_data ?? off.ecoscore_data) as Json | undefined
  const agbCode = str((scoreData?.agribalyse as Json | undefined)?.code)
  const firstOrigin = tags(off.origins_tags)[0]

  return {
    barcode,
    productName: str(off.product_name) ?? str(off.product_name_vi) ?? str(off.product_name_en) ?? `Product ${barcode}`,
    brand: str(off.brands)?.split(',')[0].trim() ?? null,
    size: str(off.quantity),
    imageUrl: str(off.image_front_url),
    baselineCode: agbCode ? `agb:${agbCode}` : null,
    originCountry: firstOrigin ? (ORIGIN_TAG_TO_ISO[firstOrigin] ?? null) : null,
    packagingMaterials: tags(off.packaging_materials_tags),
    certifications: labels,
    energyLabelStars: null,
    containsPalmOil: analysis.includes('en:palm-oil') ? true : analysis.includes('en:palm-oil-free') ? false : null,
    palmOilRspo: labels.includes(RSPO_TAG),
    offEnvironmentalScore: num(off.environmental_score_score) ?? num(off.ecoscore_score),
    dataSource: 'openfoodfacts',
    verified: false,
    rawData: off,
  }
}

// Điểm nền Agribalyse mà OFF gửi kèm (ecoscore_data.agribalyse) — dùng khi mã chưa có trong category_baselines
export function offBaseline(off: Json): CategoryBaseline | null {
  const scoreData = (off.environmental_score_data ?? off.ecoscore_data) as Json | undefined
  const agb = scoreData?.agribalyse as Json | undefined
  const code = str(agb?.code)
  const ef = num(agb?.ef_total)
  if (!code || ef == null) return null
  return {
    code: `agb:${code}`,
    kind: Number(agb?.is_beverage) === 1 ? 'beverage' : 'food',
    name: `Agribalyse ${code} (automatically added from Open Food Facts)`,
    efSingleScore: ef,
    baselineScore: null,
    source: 'Agribalyse via Open Food Facts ecoscore_data.agribalyse',
  }
}

// Trả về sản phẩm (found), không có (status 0), hoặc ném lỗi khi kho đó không trả lời hợp lệ
async function queryHost(host: string, barcode: string, fetchImpl: typeof fetch): Promise<Json | null> {
  const res = await fetchImpl(`${host}/api/v2/product/${barcode}.json?fields=${FIELDS}`, {
    headers: { 'User-Agent': config.offUserAgent },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (res.status !== 200 && res.status !== 404) throw new Error(`OFF ${host} HTTP ${res.status}`)
  const body = (await res.json()) as Json
  return body.status === 1 && body.product ? (body.product as Json) : null
}

export async function lookupOff(barcode: string, fetchImpl: typeof fetch = fetch): Promise<OffLookup> {
  const results = await Promise.allSettled(HOSTS.map((h) => queryHost(h, barcode, fetchImpl)))
  for (const r of results) {
    if (r.status === 'fulfilled' && r.value) return { found: true, product: offToProduct(barcode, r.value) }
  }
  if (results.every((r) => r.status === 'rejected')) {
    throw new AppError(503, 'LOOKUP_UNAVAILABLE', 'Không tra cứu được dữ liệu sản phẩm lúc này, vui lòng thử lại sau')
  }
  return { found: false }
}
