import 'server-only'
import fs from 'node:fs'
import path from 'node:path'
import { loadReviews, mergeReview, type ReviewFile } from '../scripts/reviews.mjs'
import { isPlaceholder, type ArtGroup, type ArtRecord, type ArtSummary, type SeedRecord, type SeedSummary } from './types'

/** Seed JSON files live in ../data (repo root). Override with SEED_DATA_DIR. */
export const DATA_DIR = process.env.SEED_DATA_DIR ?? path.resolve(process.cwd(), '..', 'data')
export const ARTEN_DIR = path.join(DATA_DIR, 'arten')
export const PHOTO_DIR = process.env.SEED_PHOTO_DIR ?? path.resolve(process.cwd(), '..', 'fotos')

const NON_SEED = new Set(['status_recherche.json'])

export function listSeedFiles(): string[] {
  return fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.json') && !NON_SEED.has(f))
}

export function getAllSeeds(): SeedRecord[] {
  return listSeedFiles()
    .map((f) => JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf8')) as SeedRecord)
    .sort((a, b) => a.display_pid.localeCompare(b.display_pid, 'de'))
}

export function getSeed(id: string): SeedRecord | null {
  if (!/^[a-z0-9-]+$/.test(id)) return null
  const file = path.join(DATA_DIR, `${id}.json`)
  if (!fs.existsSync(file)) return null
  return JSON.parse(fs.readFileSync(file, 'utf8')) as SeedRecord
}

/** Validates id (slug) and writes data/<id>.json atomically. Used by the add/edit API. */
export function saveSeed(seed: SeedRecord, opts: { overwrite: boolean }): void {
  if (!/^[a-z0-9-]+$/.test(seed.id)) throw new Error('Ungültige ID (nur a-z, 0-9, -)')
  const file = path.join(DATA_DIR, `${seed.id}.json`)
  if (!opts.overwrite && fs.existsSync(file)) throw new Error('ID existiert bereits')
  const tmp = `${file}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(seed, null, 1) + '\n', 'utf8')
  fs.renameSync(tmp, file)
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function summarize(s: SeedRecord): SeedSummary {
  const [family = '', genus = ''] = s.category.split(',').map((x) => x.trim())
  const counts = { tuete: 0, recherche: 0, schaetzung: 0 }
  for (const v of Object.values(s.sources)) if (v && v in counts) counts[v as keyof typeof counts]++
  const total = counts.tuete + counts.recherche + counts.schaetzung || 1
  const expiry = s.seed.expiry
  const expired = !!expiry && /^\d{4}-\d{2}/.test(expiry) && expiry.slice(0, 7) < new Date().toISOString().slice(0, 7)
  return {
    id: s.id,
    art: s.art,
    name: s.display_pid,
    variety: s.seed.variety,
    brand: s.seed.brand.split(' (')[0],
    scientificName: s.scientific_name,
    family,
    genus,
    commonNames: s.common_names,
    sowIndoor: s.seed.sow_indoor_months ?? [],
    sowOutdoor: s.seed.sow_outdoor_months ?? [],
    harvest: s.seed.harvest_months ?? [],
    daysToHarvest: s.seed.days_to_harvest,
    hardiness: s.seed.hardiness,
    minTemp: s.thresholds.min_temp,
    maxTemp: s.thresholds.max_temp,
    expiry,
    expired,
    rowSpacingCm: s.seed.row_spacing_cm,
    plantSpacingCm: s.seed.plant_spacing_cm,
    varietyKey: varietyKey(s.seed.variety || s.display_pid),
    photo: s.fotos?.find((f) => fs.existsSync(path.join(PHOTO_DIR, `${f}.jpg`))) ?? null,
    quality: {
      tuete: counts.tuete / total,
      recherche: counts.recherche / total,
      schaetzung: counts.schaetzung / total,
    },
  }
}

export function getAllSummaries(): SeedSummary[] {
  return getAllSeeds().map(summarize)
}

export function varietyKey(v: string): string {
  return slugify(v.replace(/\(.*?\)/g, ''))
}

// ---------- Species layer ----------
/** Human reviews (data/reviews/<art>.json); invalid files fail the build here (and in validate-reviews.mjs). */
let reviewCache: Map<string, ReviewFile> | null = null
export function getReviews(): Map<string, ReviewFile> {
  if (reviewCache && process.env.NODE_ENV === 'production') return reviewCache
  const known = new Set(fs.existsSync(ARTEN_DIR) ? fs.readdirSync(ARTEN_DIR).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : [])
  const { reviews, errors } = loadReviews(DATA_DIR, known)
  if (errors.length) throw new Error(`Ungültige Prüfdateien in data/reviews:\n${errors.join('\n')}`)
  return (reviewCache = reviews)
}

const readArt = (file: string, slug: string): ArtRecord =>
  mergeReview(JSON.parse(fs.readFileSync(file, 'utf8')) as ArtRecord, getReviews().get(slug))

export function getAllArten(): ArtRecord[] {
  if (!fs.existsSync(ARTEN_DIR)) return []
  return fs
    .readdirSync(ARTEN_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => readArt(path.join(ARTEN_DIR, f), f.slice(0, -5)))
}

export function getArt(slug: string): ArtRecord | null {
  if (!/^[a-z0-9-]+$/.test(slug)) return null
  const file = path.join(ARTEN_DIR, `${slug}.json`)
  return fs.existsSync(file) ? readArt(file, slug) : null
}

/** Every art slug that has a page: referenced by a packet (even if its arten record is missing) or a placeholder record. */
export function getAllPageSlugs(): string[] {
  return [...new Set([...getAllArtSlugs(), ...getAllArten().map((a) => a.art)])].sort()
}

/** Every art slug referenced by a packet, even if its arten record is still missing. */
export function getAllArtSlugs(): string[] {
  return [...new Set(getAllSeeds().map((s) => s.art))].sort()
}

/** `fallback` (a packet of the art) may be null only when `record` exists (placeholder pages without packets). */
export function summarizeArt(slug: string, record: ArtRecord | null, fallback: SeedRecord | null): ArtSummary {
  // A placeholder has no profile data (null fields): summarise it like a missing record, but keep names and companions.
  const rec = isPlaceholder(record) ? null : record
  return {
    art: slug,
    taxon: record?.taxon ?? fallback?.scientific_name ?? slug,
    nameDe: record?.name_de ?? fallback?.display_pid ?? slug,
    family: record?.family ?? fallback?.category.split(',')[0].trim() ?? '',
    hasProfile: !!rec,
    soil: rec?.soil ?? null,
    indoorOnly: rec?.location.indoor_only ?? false,
    location: rec?.location ?? null,
    frost: rec?.frost ?? null,
    lifecycle: rec?.lifecycle ?? null,
    heightCm: rec?.height_cm ?? null,
    spreadCm: rec?.spread_cm ?? null,
    areaM2: rec?.area_m2 ?? null,
    timing: rec?.timing ?? null,
    preCultivate: rec?.timing.pre_cultivate ?? null,
    harvestWindows: rec?.harvest_windows ?? null,
    daysToHarvest: rec?.days_to_harvest ?? null,
    climateNeeds: rec?.climate_needs ?? null,
    greenhouseModes: rec?.greenhouse_use?.modes ?? null,
    heatStressC: rec?.temperature?.heat_stress_c ?? null,
    heatEffect: rec?.temperature?.heat_effect ?? null,
    reviewStatus: record?.review?.status ?? null,
    reviewCheckedOn: record?.review?.checked_on ?? null,
    reviewBy: record?.review?.checked_by ?? null,
    compost: rec?.clearing.compost ?? null,
    compostDiseased: rec?.clearing.compost_diseased ?? null,
    companionsGood: (record?.companions.good ?? []).map((c) => c.art).filter((a): a is string => !!a),
    companionsBad: (record?.companions.bad ?? []).map((c) => c.art).filter((a): a is string => !!a),
  }
}

/** Catalog groups: one per art, varieties deduplicated by varietyKey. Sorted by German name. */
export function getArtGroups(): ArtGroup[] {
  const seeds = getAllSeeds()
  const recs = new Map(getAllArten().map((a) => [a.art, a]))
  const byArt = new Map<string, SeedRecord[]>()
  for (const s of seeds) byArt.set(s.art, [...(byArt.get(s.art) ?? []), s])
  const groups: ArtGroup[] = []
  for (const [slug, list] of byArt) {
    const art = summarizeArt(slug, recs.get(slug) ?? null, list[0])
    const vmap = new Map<string, { key: string; variety: string; packets: SeedSummary[] }>()
    for (const s of list) {
      const sum = summarize(s)
      const v = vmap.get(sum.varietyKey) ?? { key: sum.varietyKey, variety: s.seed.variety || s.display_pid, packets: [] }
      v.packets.push(sum)
      vmap.set(sum.varietyKey, v)
    }
    groups.push({ art, varieties: [...vmap.values()], packetCount: list.length })
  }
  return groups.sort((a, b) => a.art.nameDe.localeCompare(b.art.nameDe, 'de'))
}
