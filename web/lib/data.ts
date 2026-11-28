import 'server-only'
import fs from 'node:fs'
import path from 'node:path'
import type { SeedRecord, SeedSummary } from './types'

/** Seed JSON files live in ../data (repo root). Override with SEED_DATA_DIR. */
export const DATA_DIR = process.env.SEED_DATA_DIR ?? path.resolve(process.cwd(), '..', 'data')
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
    photo: s.fotos?.[0] ?? null,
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
