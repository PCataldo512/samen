#!/usr/bin/env node
// Read-only API v1 for external apps (e.g. project00 / gewaechshaus). Writes public/api/v1/.
// Contract: web/API.md. Breaking changes => new version folder (v2), v1 stays as is.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadReviews, mergeReview } from './reviews.mjs'

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DATA = path.resolve(WEB, '..', 'data')
const OUT = path.join(WEB, 'public', 'api', 'v1')

const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const packets = fs
  .readdirSync(DATA)
  .filter((f) => f.endsWith('.json') && f !== 'status_recherche.json')
  .map((f) => readJson(path.join(DATA, f)))
  .sort((a, b) => a.id.localeCompare(b.id))
const artFiles = fs.readdirSync(path.join(DATA, 'arten')).filter((f) => f.endsWith('.json'))
// human reviews (data/reviews/<art>.json) are merged into review; validate-reviews.mjs enforces validity
const { reviews } = loadReviews(DATA, new Set(artFiles.map((f) => f.slice(0, -5))))
const arten = artFiles
  .map((f) => readJson(path.join(DATA, 'arten', f)))
  .map((a) => mergeReview(a, reviews.get(a.art)))
  .sort((a, b) => a.art.localeCompare(b.art))

// ---------- inventar.csv: exactly the 46 columns of gewaechshaus M2 (services/inventory/csvfile.py KNOWN_COLUMNS)
export const INVENTAR_COLUMNS = [
  'id', 'display_name', 'alias', 'scientific_name', 'category', 'origin', 'common_names',
  'th_max_light_mmol', 'th_min_light_mmol', 'th_max_light_lux', 'th_min_light_lux',
  'th_max_temp', 'th_min_temp', 'th_max_env_humid', 'th_min_env_humid',
  'th_max_soil_moist', 'th_min_soil_moist', 'th_max_soil_ec', 'th_min_soil_ec',
  'care_light', 'care_watering', 'care_soil', 'care_soil_ph', 'care_fertilization',
  'care_pruning', 'seed_brand', 'seed_variety', 'seed_ean', 'seed_lot', 'seed_packed',
  'seed_expiry', 'seed_sow_indoor_months', 'seed_sow_outdoor_months', 'seed_harvest_months',
  'seed_row_spacing_cm', 'seed_plant_spacing_cm', 'seed_depth_cm', 'seed_days_to_harvest',
  'seed_quantity', 'seed_hardiness', 'felder_tuete', 'felder_recherche', 'felder_schaetzung',
  'urls', 'fotos', 'notes',
]
const str = (v) => (v === null || v === undefined ? '' : Array.isArray(v) ? v.join(',') : String(v))
const fieldsBy = (p, kind) =>
  Object.entries(p.sources ?? {})
    .filter(([, v]) => v === kind)
    .map(([k]) => k)
    .join(', ')

function inventarRow(p) {
  const r = {
    id: p.id,
    display_name: p.display_pid,
    alias: p.alias,
    scientific_name: p.scientific_name,
    category: p.category,
    origin: p.origin,
    common_names: (p.common_names ?? []).map((c) => `${c.name} (${c.lang})`).join('; '),
    felder_tuete: fieldsBy(p, 'tuete'),
    felder_recherche: fieldsBy(p, 'recherche'),
    felder_schaetzung: fieldsBy(p, 'schaetzung'),
    urls: (p.urls ?? []).join(' | '),
    fotos: (p.fotos ?? []).join(', '),
    notes: p.notes,
  }
  for (const [k, v] of Object.entries(p.thresholds ?? {})) r[`th_${k}`] = str(v)
  for (const [k, v] of Object.entries(p.care ?? {})) r[`care_${k}`] = str(v)
  for (const [k, v] of Object.entries(p.seed ?? {})) r[`seed_${k}`] = str(v)
  return INVENTAR_COLUMNS.map((c) => str(r[c]))
}

const csvCell = (v) => {
  // strip control chars the importer would flag (keep \n inside notes, quoted)
  const s = v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u00ad\u200b-\u200f\u2060\ufeff]/g, '')
  return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
export function inventarCsv(list) {
  const lines = [INVENTAR_COLUMNS, ...list.map(inventarRow)].map((row) => row.map(csvCell).join(';'))
  return '﻿' + lines.join('\r\n') + '\r\n'
}

// ---------- arten.json: species records + aggregates from their packets
const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null)
const envelope = (vals) => {
  const v = vals.map(num).filter((x) => x !== null)
  return v.length ? [Math.min(...v), Math.max(...v)] : null
}
const median = (vals) => {
  const v = vals.map(num).filter((x) => x !== null).sort((a, b) => a - b)
  return v.length ? v[Math.floor((v.length - 1) / 2)] : null
}
function artWithAggregates(a) {
  const ps = packets.filter((p) => p.art === a.art)
  return {
    ...a,
    packets: ps.map((p) => ({ id: p.id, variety: p.seed.variety, brand: p.seed.brand, expiry: p.seed.expiry })),
    // Derived from packets (source per packet field in tueten.json). Ranges = [lowest, highest] over packets.
    aggregates: {
      temp_min_c: envelope(ps.map((p) => p.thresholds.min_temp)),
      temp_max_c: envelope(ps.map((p) => p.thresholds.max_temp)),
      rh_min_pct: envelope(ps.map((p) => p.thresholds.min_env_humid)),
      rh_max_pct: envelope(ps.map((p) => p.thresholds.max_env_humid)),
      plant_spacing_cm: median(ps.map((p) => p.seed.plant_spacing_cm)),
      row_spacing_cm: median(ps.map((p) => p.seed.row_spacing_cm)),
      depth_cm: median(ps.map((p) => p.seed.depth_cm)),
      days_to_harvest: envelope(ps.map((p) => p.seed.days_to_harvest)),
    },
  }
}

// ---------- write
fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(OUT, { recursive: true })
const files = {
  'arten.json': JSON.stringify(arten.map(artWithAggregates), null, 1) + '\n',
  'tueten.json': JSON.stringify(packets, null, 1) + '\n',
  'inventar.csv': inventarCsv(packets),
  // climate presets (anchors for the calendar, July mean, winter minimum, zone, station, sources/licences)
  'klima.json': JSON.stringify(readJson(path.join(WEB, 'lib', 'climate-presets.json')), null, 1) + '\n',
}
for (const [name, body] of Object.entries(files)) fs.writeFileSync(path.join(OUT, name), body)
fs.copyFileSync(path.join(DATA, 'arten', 'SCHEMA.md'), path.join(OUT, 'SCHEMA.md'))

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex')
const index = {
  api: 'samen-datenbank',
  version: 1,
  generated: new Date().toISOString(),
  docs: 'https://github.com/PCataldo512/samen/blob/main/web/API.md',
  files: Object.fromEntries(
    Object.entries(files).map(([name, body]) => [name, { bytes: Buffer.byteLength(body), sha256: sha(body) }]),
  ),
  // arten includes placeholder records (review.status "platzhalter", no packets, null profile fields); platzhalter counts them.
  counts: { klima: readJson(path.join(WEB, 'lib', 'climate-presets.json')).presets.length, tueten: packets.length, arten: arten.length, platzhalter: arten.filter((a) => a.review?.status === 'platzhalter').length },
  // Combined hash: if this is unchanged, nothing changed. Cheap poll target for clients.
  data_sha256: sha(Object.values(files).join('')),
}
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 1) + '\n')
console.log(`api/v1: ${packets.length} tueten, ${arten.length} arten (${index.counts.platzhalter} Platzhalter), inventar.csv ${index.files['inventar.csv'].bytes} B`)
