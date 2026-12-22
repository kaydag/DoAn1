// So sánh điểm OFF với điểm tự tính cho một barcode thật: npm run check:off <barcode>
// Gọi mạng thật — không chạy trong npm test.
import { beverageBaseline, foodBaseline } from '../src/services/greenScore/baseline.js'
import { lookupOff } from '../src/services/openFoodFacts.js'

const barcode = process.argv[2]
if (!barcode) {
  console.error('Cách dùng: npm run check:off <barcode>')
  process.exit(1)
}

const result = await lookupOff(barcode)
if (!result.found) {
  console.log('Không tìm thấy sản phẩm trên Open Food Facts')
  process.exit(0)
}

const { product } = result
const raw = product.rawData as Record<string, Record<string, Record<string, unknown>>>
const agb = (raw.environmental_score_data ?? raw.ecoscore_data)?.agribalyse

console.log(`Sản phẩm:          ${product.productName} (${product.brand ?? 'không rõ hãng'})`)
console.log(`Green-Score OFF:   ${product.offEnvironmentalScore ?? 'không có'}`)
console.log(`baseline_code:     ${product.baselineCode ?? 'không có'}`)

if (agb?.ef_total != null) {
  const ef = Number(agb.ef_total)
  const isBeverage = Number(agb.is_beverage) === 1
  const ours = isBeverage ? beverageBaseline(ef) : foodBaseline(ef)
  console.log(`EF single score:   ${ef} mPt/kg (${isBeverage ? 'đồ uống' : 'thực phẩm'})`)
  console.log(`Điểm nền OFF:      ${agb.score}`)
  console.log(`Điểm nền tự tính:  ${ours}`)
  console.log(`Fixture JSON:      ${JSON.stringify({ barcode, name: product.productName, code: agb.code, ef_total: ef, score: agb.score, is_beverage: isBeverage ? 1 : 0 })}`)
}
