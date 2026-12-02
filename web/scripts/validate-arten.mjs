#!/usr/bin/env node
// Validates data/arten/*.json against data/arten/SCHEMA.md and checks packet -> art links.
// Usage: node scripts/validate-arten.mjs [slug ...]   (exit 1 on errors; warnings don't fail)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data')
const ARTEN = path.join(DATA, 'arten')
const SLUG = /^[a-z0-9-]+$/
const E = {
  lifecycle: ['annual', 'biennial', 'perennial'],
  frost: ['tender', 'half_hardy', 'hardy'],
  rating: ['good', 'ok', 'poor'],
  pre: ['required', 'optional', 'no'],
  method: ['pull', 'cut_at_ground', 'leave_roots', 'perennial_cutback', 'harvest_whole'],
  compost: ['yes', 'chopped', 'no'],
  compostD: ['yes', 'hot_only', 'no'],
  src: ['recherche', 'schaetzung', 'tuete'],
  heat: ['low', 'medium', 'high'],
  csrc: ['recherche', 'volkswissen', 'schaetzung'],
  review: ['entwurf', 'platzhalter', 'recherchiert', 'geprueft'],
}
const errors = []
const warns = []
const err = (f, m) => errors.push(`${f}: ${m}`)
const warn = (f, m) => warns.push(`${f}: ${m}`)
const pair = (v) => Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'number') && v[0] <= v[1]
const isStr = (v) => typeof v === 'string' && v.trim().length > 0
const range = (f, k, v, { nullable = true, lo = -Infinity, hi = Infinity } = {}) => {
  if (v === null || v === undefined) return nullable || err(f, `${k} required`)
  if (!Array.isArray(v) || v.length !== 2 || !v.every((x) => typeof x === 'number'))
    return err(f, `${k} must be [min,max] numbers or null`)
  if (v[0] > v[1]) err(f, `${k} min > max`)
  if (v[0] < lo || v[1] > hi) err(f, `${k} out of plausible range ${lo}..${hi}`)
}

const all = fs.readdirSync(ARTEN).filter((f) => f.endsWith('.json'))
const known = new Set(all.map((f) => f.slice(0, -5)))
const STRICT = process.argv.includes('--strict')
const placeholders = new Set(
  all.filter((f) => JSON.parse(fs.readFileSync(path.join(ARTEN, f), 'utf8')).review?.status === 'platzhalter').map((f) => f.slice(0, -5)),
)
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const files = only.length ? only.map((s) => `${s}.json`) : all

for (const file of files) {
  const f = file
  let a
  try {
    a = JSON.parse(fs.readFileSync(path.join(ARTEN, file), 'utf8'))
  } catch (e) {
    err(f, `unreadable JSON: ${e.message}`)
    continue
  }
  if (a.art !== file.slice(0, -5)) err(f, `art "${a.art}" != file name`)
  if (!SLUG.test(a.art ?? '')) err(f, 'art slug invalid')
  // Placeholder (review.status "platzhalter"): taxon, names, family, lifecycle, frost and companions only;
  // everything else may be null. Replaced in place once a packet of that taxon is added and researched.
  const PH = a.review?.status === 'platzhalter'
  for (const k of PH ? ['taxon', 'name_de', 'family', 'updated'] : ['taxon', 'name_de', 'family', 'soil_note', 'updated'])
    if (!isStr(a[k])) err(f, `${k} missing`)
  if (!Array.isArray(a.synonyms)) err(f, 'synonyms must be array')
  if (!E.lifecycle.includes(a.lifecycle)) err(f, `lifecycle ${a.lifecycle}`)
  if (!E.frost.includes(a.frost)) err(f, `frost ${a.frost}`)
  if (!PH) {
    const L = a.location ?? {}
    for (const k of ['outdoor', 'greenhouse', 'container', 'indoor_only'])
      if (typeof L[k] !== 'boolean') err(f, `location.${k} must be boolean`)
    if (L.indoor_only && (L.outdoor || L.greenhouse)) err(f, 'indoor_only conflicts with outdoor/greenhouse')
    for (const k of ['sand', 'loam', 'clay', 'humus']) if (!E.rating.includes(a.soil?.[k])) err(f, `soil.${k}`)
    range(f, 'ph', a.ph, { lo: 4, hi: 9 })
    range(f, 'height_cm', a.height_cm, { nullable: false, lo: 1, hi: 500 })
    range(f, 'spread_cm', a.spread_cm, { nullable: false, lo: 1, hi: 400 })
    if (typeof a.area_m2 !== 'number' || a.area_m2 <= 0 || a.area_m2 > 10) err(f, 'area_m2 must be number 0..10')
    const T = a.timing
    if (!T) err(f, 'timing missing')
    else {
      if (!E.pre.includes(T.pre_cultivate)) err(f, `timing.pre_cultivate ${T.pre_cultivate}`)
      for (const k of ['indoor_sow_weeks', 'transplant_weeks', 'direct_sow_weeks', 'autumn_sow_weeks'])
        range(f, `timing.${k}`, T[k], { lo: -40, hi: 40 })
      range(f, 'timing.weeks_to_transplant', T.weeks_to_transplant, { lo: 1, hi: 30 })
      if (T.min_soil_temp_c !== null && typeof T.min_soil_temp_c !== 'number') err(f, 'timing.min_soil_temp_c')
      if (T.pre_cultivate === 'required' && (!T.indoor_sow_weeks || !T.transplant_weeks))
        err(f, 'pre_cultivate=required needs indoor_sow_weeks and transplant_weeks')
      if (T.pre_cultivate === 'no' && T.indoor_sow_weeks) warn(f, 'pre_cultivate=no but indoor_sow_weeks set')
      if (!T.indoor_sow_weeks && !T.direct_sow_weeks && !T.autumn_sow_weeks) err(f, 'no sowing window at all')
    }
    const P = a.pricking
    if (!P || typeof P.needed !== 'boolean') err(f, 'pricking.needed')
    else if (P.needed && (!isStr(P.when) || !isStr(P.how))) err(f, 'pricking.when/how required when needed')
  }
  for (const side of ['good', 'bad']) {
    const list = a.companions?.[side]
    if (!Array.isArray(list)) {
      err(f, `companions.${side} must be array`)
      continue
    }
    for (const c of list) {
      if (!isStr(c.name) || !isStr(c.why)) err(f, `companions.${side}: name/why missing`)
      if (c.art != null && !SLUG.test(c.art)) err(f, `companions.${side}: bad slug ${c.art}`)
      if (c.art && !known.has(c.art)) warn(f, `companion ${c.art} (${c.name}) not in data/arten (ok if not grown)`)
      if (c.art === a.art) err(f, 'companion is itself')
    }
  }
  if (!PH) {
    const C = a.clearing ?? {}
    if (!E.method.includes(C.method)) err(f, `clearing.method ${C.method}`)
    if (!E.compost.includes(C.compost)) err(f, `clearing.compost ${C.compost}`)
    if (!E.compostD.includes(C.compost_diseased)) err(f, `clearing.compost_diseased ${C.compost_diseased}`)
    if (!isStr(C.note) || !isStr(C.compost_note)) err(f, 'clearing.note/compost_note')
  }
  // ---------- schema v2.1: germination, light, temperature, greenhouse_use (warnings until the sweep is done)
  if (!PH) {
    const G = a.germination
    if (G == null) warn(f, 'v2.1: germination missing')
    else {
      for (const k of ['min_c', 'max_c']) if (G[k] != null && typeof G[k] !== 'number') err(f, `germination.${k}`)
      for (const k of ['opt_c', 'days']) if (G[k] != null && !pair(G[k])) err(f, `germination.${k} must be [min,max]`)
      if (G.light != null && !['light', 'dark', 'neutral'].includes(G.light)) err(f, `germination.light ${G.light}`)
      if (typeof G.min_c === 'number' && pair(G.opt_c) && G.min_c > G.opt_c[0]) err(f, 'germination.min_c > opt_c')
    }
    if (a.light == null) warn(f, 'v2.1: light missing')
    else if (!['full_sun', 'sun_partial', 'partial_shade'].includes(a.light)) err(f, `light ${a.light}`)
    const Tm = a.temperature
    if (Tm == null) warn(f, 'v2.1: temperature missing')
    else {
      if (Tm.growth_opt_c != null && !pair(Tm.growth_opt_c)) err(f, 'temperature.growth_opt_c must be [min,max]')
      if (Tm.heat_stress_c != null && typeof Tm.heat_stress_c !== 'number') err(f, 'temperature.heat_stress_c')
      if (Tm.heat_stress_c != null && !isStr(Tm.heat_effect)) err(f, 'temperature.heat_effect required with heat_stress_c')
    }
    const GU = a.greenhouse_use
    if (GU == null) warn(f, 'v2.1: greenhouse_use missing')
    else {
      const M = ['summer_heat', 'early_spring', 'autumn_winter', 'overwinter', 'not_useful']
      if (!Array.isArray(GU.modes) || !GU.modes.length || GU.modes.some((m) => !M.includes(m))) err(f, `greenhouse_use.modes ${JSON.stringify(GU.modes)}`)
      if (!isStr(GU.note)) err(f, 'greenhouse_use.note')
    }
  }
  // ---------- schema v2.2: root_depth_cm (warning until the sweep is done)
  if (!PH) {
    if (a.root_depth_cm == null) warn(f, 'v2.2: root_depth_cm missing')
    else if (!pair(a.root_depth_cm) || a.root_depth_cm[0] <= 0 || a.root_depth_cm[1] > 300) err(f, `root_depth_cm ${JSON.stringify(a.root_depth_cm)}`)
  }
  for (const [k, v] of Object.entries(a.sources ?? {})) {
    if (!(k in a)) err(f, `sources.${k}: no such field`)
    if (!E.src.includes(v)) err(f, `sources.${k} = ${v}`)
    if (v === 'recherche' && !(a.quellen?.[k]?.length)) err(f, `sources.${k}=recherche but no quellen.${k}`)
  }
  if (PH) {
    for (const [k, v] of Object.entries(a.sources ?? {}))
      if (v !== 'schaetzung') err(f, `placeholder: sources.${k} must be schaetzung, not ${v}`)
    if (Object.keys(a.belege ?? {}).length) err(f, 'placeholder: belege must be empty')
    for (const k of ['harvest_windows']) if (a[k] != null && !Array.isArray(a[k])) err(f, `${k} must be array or null`)
    for (const side of ['good', 'bad'])
      for (const c of a.companions?.[side] ?? [])
      {
        if (!E.csrc.includes(c.source)) err(f, `companions.${side} ${c.name}: source ${c.source}`)
        if (c.source === 'recherche' && !/^https?:\/\//.test(c.quelle ?? '')) err(f, `companions.${side} ${c.name}: recherche needs quelle URL`)
      }
  } else
    for (const k of ['soil', 'timing', 'companions', 'clearing', 'pricking', 'location', 'height_cm'])
      if (!a.sources?.[k]) err(f, `sources.${k} missing`)

  // ---------- schema v2 (required with --strict or when review.status != entwurf)
  const v2 = !PH && (STRICT || (a.review && a.review.status !== 'entwurf'))
  if (v2) {
    if (!Array.isArray(a.harvest_windows) || !a.harvest_windows.length) err(f, 'harvest_windows missing')
    else
      for (const w of a.harvest_windows) {
        if (!['last_frost', 'first_frost'].includes(w.anchor)) err(f, `harvest_windows.anchor ${w.anchor}`)
        range(f, 'harvest_windows.weeks', w.weeks, { nullable: false, lo: -30, hi: 60 })
      }
    range(f, 'days_to_harvest', a.days_to_harvest, { lo: 5, hi: 400 })
    const N = a.climate_needs
    if (!N) err(f, 'climate_needs missing')
    else {
      if (!E.heat.includes(N.heat)) err(f, `climate_needs.heat ${N.heat}`)
      for (const k of ['min_july_mean_c', 'min_frost_free_days', 'winter_min_c'])
        if (!(k in N) || (N[k] !== null && typeof N[k] !== 'number')) err(f, `climate_needs.${k} must be number or null`)
    }
    for (const side of ['good', 'bad'])
      for (const c of a.companions?.[side] ?? []) {
        if (!E.csrc.includes(c.source)) err(f, `companions.${side} ${c.name}: source ${c.source}`)
        if (c.source === 'recherche' && !/^https?:\/\//.test(c.quelle ?? '')) err(f, `companions.${side} ${c.name}: recherche needs quelle URL`)
      }
    for (const [k, v] of Object.entries(a.sources ?? {})) {
      if (v !== 'recherche') continue
      const b = a.belege?.[k]
      if (!Array.isArray(b) || !b.length) err(f, `sources.${k}=recherche but no belege.${k}`)
      else
        for (const e of b) {
          if (!/^https?:\/\//.test(e.url ?? '')) err(f, `belege.${k}: bad url`)
          if (typeof e.quote !== 'string' || e.quote.length < 20 || e.quote.length > 400) err(f, `belege.${k}: quote must be 20-400 chars`)
        }
    }
    if (!a.review || !E.review.includes(a.review.status)) err(f, 'review.status')
  }
  for (const [k, v] of Object.entries(a.quellen ?? {}))
    for (const u of [v].flat()) if (!/^https?:\/\//.test(u)) err(f, `quellen.${k}: not a URL ${u}`)
}

if (!only.length) {
  for (const p of fs.readdirSync(DATA).filter((f) => f.endsWith('.json') && f !== 'status_recherche.json')) {
    const d = JSON.parse(fs.readFileSync(path.join(DATA, p), 'utf8'))
    if (!d.art) err(p, 'packet has no art')
    else if (!known.has(d.art)) warn(p, `art ${d.art} has no data/arten record yet`)
    else if (placeholders.has(d.art)) warn(p, `art ${d.art} is still a placeholder: research the profile and overwrite data/arten/${d.art}.json (see SCHEMA.md)`)
  }
}
for (const w of warns) console.log('WARN ', w)
for (const e of errors) console.log('ERROR', e)
console.log(`${files.length} art file(s) checked: ${errors.length} error(s), ${warns.length} warning(s)`)
process.exit(errors.length ? 1 : 0)
