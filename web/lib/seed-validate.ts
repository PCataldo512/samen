import type { SeedRecord } from './types'
import { ART_RE, ID_RE } from './slug'

export type Errors = Record<string, string>

const RANGES: Record<string, [number, number]> = {
  'seed.row_spacing_cm': [0, 1000],
  'seed.plant_spacing_cm': [0, 1000],
  'seed.depth_cm': [0, 100],
  'seed.days_to_harvest': [1, 1000],
  light_mmol: [0, 5000],
  light_lux: [0, 200000],
  temp: [-60, 80],
  env_humid: [0, 100],
  soil_moist: [0, 100],
  soil_ec: [0, 20000],
}

function checkNum(e: Errors, key: string, v: number | null, [lo, hi]: [number, number]) {
  if (v === null) return
  if (!Number.isFinite(v)) e[key] = 'Keine gültige Zahl'
  else if (v < lo || v > hi) e[key] = `Wert zwischen ${lo} und ${hi} erwartet`
}

export function validateRecord(r: SeedRecord): Errors {
  const e: Errors = {}
  if (!r.id) e.id = 'ID ist erforderlich'
  else if (!ID_RE.test(r.id)) e.id = 'Nur a-z, 0-9 und Bindestrich erlaubt'
  if (!r.art) e.art = 'Art ist erforderlich'
  else if (!ART_RE.test(r.art)) e.art = 'Nur a-z, 0-9 und Bindestrich erlaubt'
  if (!r.display_pid) e.display_pid = 'Anzeigename ist erforderlich'
  if (!r.scientific_name) e.scientific_name = 'Wissenschaftlicher Name ist erforderlich'
  if (!r.seed.brand) e['seed.brand'] = 'Marke ist erforderlich'
  if (r.seed.expiry && !/^\d{4}-(0[1-9]|1[0-2])$/.test(r.seed.expiry)) e['seed.expiry'] = 'Format JJJJ-MM'
  for (const k of ['row_spacing_cm', 'plant_spacing_cm', 'depth_cm', 'days_to_harvest'] as const)
    checkNum(e, `seed.${k}`, r.seed[k], RANGES[`seed.${k}`])
  for (const k of ['sow_indoor_months', 'sow_outdoor_months', 'harvest_months'] as const)
    if (r.seed[k].some((m) => !Number.isInteger(m) || m < 1 || m > 12)) e[`seed.${k}`] = 'Monate 1-12'
  const th = r.thresholds as Record<string, number | null>
  for (const base of Object.keys(RANGES).filter((k) => !k.includes('.'))) {
    const mn = th[`min_${base}`], mx = th[`max_${base}`]
    checkNum(e, `thresholds.min_${base}`, mn, RANGES[base])
    checkNum(e, `thresholds.max_${base}`, mx, RANGES[base])
    if (mn !== null && mx !== null && Number.isFinite(mn) && Number.isFinite(mx) && mn > mx)
      e[`thresholds.min_${base}`] = 'Minimum darf nicht größer als Maximum sein'
  }
  return e
}
