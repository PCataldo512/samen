import { ANBAU_LABELS, type SeedRecord, type SourceKind } from './types'

export const THRESHOLD_KEYS = [
  'light_mmol', 'light_lux', 'temp', 'env_humid', 'soil_moist', 'soil_ec',
] as const
export const THRESHOLD_LABELS: Record<string, string> = {
  light_mmol: 'Licht (mmol)', light_lux: 'Licht (lux)', temp: 'Temperatur (°C)',
  env_humid: 'Luftfeuchte (%)', soil_moist: 'Bodenfeuchte (%)', soil_ec: 'Boden-EC (µS/cm)',
}
export const CARE_KEYS = ['light', 'watering', 'soil', 'soil_ph', 'fertilization', 'pruning'] as const
export const CARE_LABELS: Record<string, string> = {
  light: 'Licht', watering: 'Gießen', soil: 'Boden', soil_ph: 'Boden-pH',
  fertilization: 'Düngung', pruning: 'Schnitt / Erziehung',
}
export const SEED_TEXT_KEYS = ['brand', 'variety', 'ean', 'lot', 'packed', 'expiry', 'quantity', 'hardiness'] as const
export const SEED_NUM_KEYS = ['row_spacing_cm', 'plant_spacing_cm', 'depth_cm', 'days_to_harvest'] as const
export const SEED_MONTH_KEYS = ['sow_indoor_months', 'sow_outdoor_months', 'harvest_months'] as const
export const LANGS = ['de', 'en', 'fr', 'it', 'es', 'nl', 'pt', 'pl', 'cs', 'sk', 'sl', 'hr', 'hu', 'ro', 'el', 'sv', 'da', 'sq'] as const

export type FormState = {
  id: string
  art: string
  display_pid: string
  alias: string
  scientific_name: string
  family: string
  genus: string
  origin: string
  common_names: { name: string; lang: string }[]
  /** keys like "max_temp" / "min_temp" */
  thresholds: Record<string, string>
  care: Record<string, string>
  seed: Record<string, string>
  months: Record<(typeof SEED_MONTH_KEYS)[number], number[]>
  anbau: Record<string, string>
  urls: string[]
  notes: string
  sources: Record<string, SourceKind>
  /** preserved when editing / importing */
  fotos: string[]
  quellen: SeedRecord['quellen']
}

export function defaultSource(path: string): SourceKind {
  return path.startsWith('seed.') ? 'tuete' : 'schaetzung'
}

export function emptyForm(): FormState {
  const thresholds: Record<string, string> = {}
  for (const k of THRESHOLD_KEYS) { thresholds[`max_${k}`] = ''; thresholds[`min_${k}`] = '' }
  const care: Record<string, string> = {}
  for (const k of CARE_KEYS) care[k] = ''
  const seed: Record<string, string> = {}
  for (const k of [...SEED_TEXT_KEYS, ...SEED_NUM_KEYS]) seed[k] = ''
  const anbau: Record<string, string> = {}
  for (const k of Object.keys(ANBAU_LABELS)) anbau[k] = ''
  return {
    id: '', art: '', display_pid: '', alias: '', scientific_name: '', family: '', genus: '', origin: '',
    common_names: [], thresholds, care, seed,
    months: { sow_indoor_months: [], sow_outdoor_months: [], harvest_months: [] },
    anbau, urls: [], notes: '', sources: {}, fotos: [], quellen: {},
  }
}

const s = (v: unknown) => (v == null ? '' : String(v))
const nums = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'number') : [])

export function fromRecord(r: Partial<SeedRecord>): FormState {
  const f = emptyForm()
  f.id = s(r.id)
  f.art = s(r.art)
  f.display_pid = s(r.display_pid)
  f.alias = s(r.alias)
  f.scientific_name = s(r.scientific_name)
  const [fam = '', gen = ''] = s(r.category).split(',').map((x) => x.trim())
  f.family = fam
  f.genus = gen
  f.origin = s(r.origin)
  f.common_names = Array.isArray(r.common_names) ? r.common_names.map((c) => ({ name: s(c?.name), lang: s(c?.lang) || 'de' })) : []
  for (const k of Object.keys(f.thresholds)) f.thresholds[k] = s((r.thresholds as Record<string, unknown> | undefined)?.[k])
  for (const k of CARE_KEYS) f.care[k] = s(r.care?.[k])
  for (const k of [...SEED_TEXT_KEYS, ...SEED_NUM_KEYS]) f.seed[k] = s(r.seed?.[k])
  for (const k of SEED_MONTH_KEYS) f.months[k] = nums(r.seed?.[k])
  for (const [k, v] of Object.entries(r.anbau ?? {})) f.anbau[k] = s(v)
  f.urls = Array.isArray(r.urls) ? r.urls.map(s) : []
  f.notes = s(r.notes)
  for (const [k, v] of Object.entries(r.sources ?? {})) if (v) f.sources[k] = v
  f.fotos = Array.isArray(r.fotos) ? r.fotos.map(s) : []
  f.quellen = r.quellen && typeof r.quellen === 'object' ? r.quellen : {}
  return f
}

/** Invalid numbers become NaN (reported by validateRecord). Accepts decimal comma. */
export function parseNum(v: string): number | null {
  const t = v.trim().replace(',', '.')
  if (t === '') return null
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN
}

export function toRecord(f: FormState): SeedRecord {
  const thresholds = {} as Record<string, number | null>
  for (const k of THRESHOLD_KEYS) {
    thresholds[`max_${k}`] = parseNum(f.thresholds[`max_${k}`] ?? '')
    thresholds[`min_${k}`] = parseNum(f.thresholds[`min_${k}`] ?? '')
  }
  const t = (k: string) => (f.seed[k] ?? '').trim()
  const anbau: Record<string, string> = {}
  for (const [k, v] of Object.entries(f.anbau)) if (v.trim()) anbau[k] = v.trim()
  const category = [f.family.trim(), f.genus.trim()].filter(Boolean).join(', ')
  const rec: SeedRecord = {
    id: f.id,
    fotos: f.fotos,
    pid: f.id,
    art: f.art.trim(),
    display_pid: f.display_pid.trim(),
    alias: f.alias.trim(),
    scientific_name: f.scientific_name.trim(),
    category,
    origin: f.origin.trim(),
    common_names: f.common_names.filter((c) => c.name.trim()).map((c) => ({ name: c.name.trim(), lang: c.lang })),
    thresholds: thresholds as SeedRecord['thresholds'],
    care: Object.fromEntries(CARE_KEYS.map((k) => [k, f.care[k].trim()])) as SeedRecord['care'],
    seed: {
      brand: t('brand'), variety: t('variety'), ean: t('ean'), lot: t('lot'), packed: t('packed'),
      expiry: t('expiry') || null,
      sow_indoor_months: [...f.months.sow_indoor_months].sort((a, b) => a - b),
      sow_outdoor_months: [...f.months.sow_outdoor_months].sort((a, b) => a - b),
      harvest_months: [...f.months.harvest_months].sort((a, b) => a - b),
      row_spacing_cm: parseNum(t('row_spacing_cm')),
      plant_spacing_cm: parseNum(t('plant_spacing_cm')),
      depth_cm: parseNum(t('depth_cm')),
      days_to_harvest: parseNum(t('days_to_harvest')),
      quantity: t('quantity'),
      hardiness: t('hardiness'),
    },
    anbau,
    sources: {},
    urls: f.urls.map((u) => u.trim()).filter(Boolean),
    notes: f.notes.trim(),
    quellen: f.quellen,
  }
  // sources for filled fields only
  const filled = (path: string): boolean => {
    const [a, b] = path.split('.')
    if (!b) {
      if (path === 'category') return !!rec.category
      if (path === 'common_names') return rec.common_names.length > 0
      return !!(rec as unknown as Record<string, string>)[path]
    }
    const v = (rec as unknown as Record<string, Record<string, unknown>>)[a][b]
    return Array.isArray(v) ? v.length > 0 : v !== null && v !== ''
  }
  const paths = ['scientific_name', 'category', 'origin', 'common_names']
  for (const k of Object.keys(rec.seed)) paths.push(`seed.${k}`)
  for (const k of Object.keys(rec.thresholds)) paths.push(`thresholds.${k}`)
  for (const k of CARE_KEYS) paths.push(`care.${k}`)
  for (const k of Object.keys(rec.anbau)) paths.push(`anbau.${k}`)
  for (const p of paths) if (filled(p)) rec.sources[p] = f.sources[p] ?? defaultSource(p)
  return rec
}

export const toJson = (r: SeedRecord) => JSON.stringify(r, null, 1) + '\n'
