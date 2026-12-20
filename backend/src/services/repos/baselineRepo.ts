import { supabase } from '../../config/supabase.js'
import type { BaselineRepo } from './types.js'

export const supabaseBaselineRepo: BaselineRepo = {
  async findByCode(code) {
    const { data, error } = await supabase.from('category_baselines').select('*').eq('code', code).maybeSingle()
    if (error) throw error
    if (!data) return null
    return {
      code: data.code,
      kind: data.kind,
      name: data.name,
      efSingleScore: data.ef_single_score == null ? null : Number(data.ef_single_score),
      baselineScore: data.baseline_score == null ? null : Number(data.baseline_score),
      source: data.source,
    }
  },

  async upsert(b) {
    const { error } = await supabase.from('category_baselines').upsert(
      {
        code: b.code,
        kind: b.kind,
        name: b.name,
        ef_single_score: b.efSingleScore,
        baseline_score: b.baselineScore,
        source: b.source,
      },
      { onConflict: 'code', ignoreDuplicates: true },
    )
    if (error) throw error
  },
}
