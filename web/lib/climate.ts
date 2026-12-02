// Climate-dependent calendar computation (pure, client-safe). See data/arten/SCHEMA.md "Climate model".
import presetFile from './climate-presets.json'
import type { ArtSummary, SeedSummary, WeekRange } from './types'

export type Climate = {
  id: string
  name: string
  /** safe last spring frost "MM-DD" (see SCHEMA.md, Climate model) */
  lastFrost: string
  /** mean first autumn frost "MM-DD" */
  firstFrost: string
  note?: string
  country?: string
  region?: string
  station?: string
  mean_last_frost?: string
  mean_first_frost?: string
  /** mean July air temperature °C; enables the greenhouse rule */
  july_mean_c?: number | null
  /** mean annual absolute minimum °C; enables the winter-protection rule */
  winter_min_c?: number | null
  zone?: string | null
  /** years of station data used; new JSON shape only */
  years?: number
  /** true when the preset rests on thin data (few years); shown as "weniger sicher" */
  uncertain?: boolean
  sources?: Record<string, { url: string; quote: string }[]>
  /** user has an unheated greenhouse / polytunnel (UI toggle, not part of presets) */
  greenhouse?: boolean
}

const FALLBACK_REFERENCE: Climate = {
  id: 'fr-nordelsass',
  name: 'Nordelsass',
  lastFrost: '05-07',
  firstFrost: '10-31',
  note: 'Strasbourg 1991-2020 (Meteostat 07190)',
}

/** Sourced presets (lib/climate-presets.json). 'custom' is built from user input. */
export const CLIMATE_PRESETS: Climate[] = ((presetFile as { presets?: Climate[] }).presets ?? []).length
  ? (presetFile as { presets: Climate[] }).presets
  : [FALLBACK_REFERENCE]
export const PRESET_RULE: string = (presetFile as { rule?: string }).rule ?? ''

export type ClimateSourceCredit = { name: string; licence?: string; licence_url?: string; attribution?: string; dataset_url?: string }
type MethodFile = { source?: string; sources?: ClimateSourceCredit[]; period?: string; min_years?: number }
const METHOD = ((presetFile as { method?: MethodFile }).method ?? {}) as MethodFile

/** Data credits (new shape: method.sources[]; old shape: single method.source string, e.g. "Meteostat ..., Lizenz CC BY-NC 4.0"). */
export const CLIMATE_CREDITS: ClimateSourceCredit[] = Array.isArray(METHOD.sources) && METHOD.sources.length
  ? METHOD.sources
  : METHOD.source
    ? [{ name: METHOD.source }]
    : [{ name: 'Meteostat', dataset_url: 'https://meteostat.net' }]

/** Hint text for presets resting on few years of data, else null. */
export const uncertainHint = (c: Climate): string | null =>
  c.uncertain ? `weniger sicher${c.years ? ` (${c.years} Jahre Daten)` : ''}` : null

/** Owner's home climate, default selection. */
export const REFERENCE_CLIMATE: Climate =
  CLIMATE_PRESETS.find((c) => c.id === 'fr-nordelsass') ?? CLIMATE_PRESETS[0]

export type CalendarMonths = {
  sowIndoor: number[]
  transplant: number[]
  sowOutdoor: number[]
  harvest: number[]
  /** true when computed from the art timing model, false when packet months were shifted */
  computed: boolean
}

export const DAY = 86_400_000
const YEAR = 2025 // non-leap reference year

export function frostDate(mmdd: string): Date {
  const [m, d] = mmdd.split('-').map(Number)
  return new Date(Date.UTC(YEAR, m - 1, d))
}

/** Months (1-12) touched by the week window [a,b] relative to anchor. Wraps around the year. */
export function weeksToMonths(anchor: Date, w: WeekRange): number[] {
  if (!w) return []
  const out = new Set<number>()
  for (let t = anchor.getTime() + w[0] * 7 * DAY; t <= anchor.getTime() + w[1] * 7 * DAY; t += 7 * DAY)
    out.add(new Date(t).getUTCMonth() + 1)
  out.add(new Date(anchor.getTime() + w[1] * 7 * DAY).getUTCMonth() + 1)
  return [...out].sort((a, b) => a - b)
}

/** Shift months by n (wrapping 1..12). */
export function shiftMonths(months: number[], n: number): number[] {
  return [...new Set(months.map((m) => ((((m - 1 + n) % 12) + 12) % 12) + 1))].sort((a, b) => a - b)
}

/**
 * Unheated greenhouse / polytunnel: season gain at each end, in days. Estimate at the low end of
 * Penn State Extension ("transplant the crop about four to six weeks earlier", "up to six weeks after the first
 * outdoor frost"), see GH_SOURCE. Applied per art only for the matching greenhouse_use modes.
 */
export const GH_SHIFT_DAYS = 28
export const GH_SOURCE = 'https://extension.psu.edu/high-tunnel-production'

const addDays = (mmdd: string, n: number) => {
  const d = new Date(frostDate(mmdd).getTime() + n * DAY)
  return `${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
}

/** Frost anchors for one art: shifted when the greenhouse toggle is on and the art benefits (greenhouse_use.modes). */
export function anchorsFor(art: ArtSummary | null, c: Climate): { lastFrost: string; firstFrost: string; spring: boolean; autumn: boolean } {
  const m = c.greenhouse ? art?.greenhouseModes ?? [] : []
  const spring = m.includes('early_spring') || m.includes('summer_heat')
  const autumn = m.includes('autumn_winter') || m.includes('overwinter')
  return {
    lastFrost: spring ? addDays(c.lastFrost, -GH_SHIFT_DAYS) : c.lastFrost,
    firstFrost: autumn ? addDays(c.firstFrost, GH_SHIFT_DAYS) : c.firstFrost,
    spring, autumn,
  }
}

/** Whole-month shift between a climate and the reference, based on last spring frost. */
export function monthShift(c: Climate): number {
  const diffDays = (frostDate(c.lastFrost).getTime() - frostDate(REFERENCE_CLIMATE.lastFrost).getTime()) / DAY
  return Math.round(diffDays / 30.4)
}

/** Harvest months from art harvest_windows (schema v2), or null if the art has none. */
export function harvestMonths(art: ArtSummary | null, c: Climate): number[] | null {
  const ws = art?.harvestWindows
  if (!ws?.length) return null
  const out = new Set<number>()
  const a = anchorsFor(art, c)
  for (const w of ws) for (const m of weeksToMonths(frostDate(w.anchor === 'first_frost' ? (w.weeks && w.weeks[0] >= 20 ? c.firstFrost : a.firstFrost) : a.lastFrost), w.weeks)) out.add(m)
  return [...out].sort((a, b) => a - b)
}

export function computeCalendar(packet: SeedSummary, art: ArtSummary | null, c: Climate): CalendarMonths {
  const shift = monthShift(c)
  const harvest = harvestMonths(art, c) ?? shiftMonths(packet.harvest, shift)
  const t = art?.timing
  if (!t) {
    return {
      sowIndoor: shiftMonths(packet.sowIndoor, shift),
      transplant: [],
      sowOutdoor: shiftMonths(packet.sowOutdoor, shift),
      harvest,
      computed: false,
    }
  }
  const a = anchorsFor(art, c)
  const last = frostDate(a.lastFrost)
  const first = frostDate(a.firstFrost)
  const sowOutdoor = [...new Set([...weeksToMonths(last, t.direct_sow_weeks), ...weeksToMonths(first, t.autumn_sow_weeks)])].sort((a, b) => a - b)
  return {
    sowIndoor: t.pre_cultivate === 'no' ? [] : weeksToMonths(last, t.indoor_sow_weeks),
    transplant: weeksToMonths(last, t.transplant_weeks),
    sowOutdoor,
    harvest,
    computed: true,
  }
}

/** Concrete date window (for "plant out between 15 May and 5 Jun") relative to a frost date. */
export function weekWindow(anchorMmdd: string, w: WeekRange): [Date, Date] | null {
  if (!w) return null
  const a = frostDate(anchorMmdd).getTime()
  return [new Date(a + w[0] * 7 * DAY), new Date(a + w[1] * 7 * DAY)]
}

export const fmtDay = (d: Date) => d.toLocaleDateString('de-DE', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** Space per plant in m²: packet spacing if present, else art value. */
export function areaPerPlant(packet: SeedSummary, art: ArtSummary | null): number | null {
  if (packet.rowSpacingCm && packet.plantSpacingCm) return (packet.rowSpacingCm * packet.plantSpacingCm) / 10_000
  return art?.areaM2 ?? null
}

/** Side of the equivalent square in cm (rounded to 5 cm from 20 cm up). */
export function areaSideCm(m2: number): number {
  const s = Math.sqrt(m2) * 100
  return s < 20 ? Math.max(1, Math.round(s)) : Math.round(s / 5) * 5
}

/** "0,06 m² (≈ 25 × 25 cm)": m² with 2 significant digits, plus the equivalent square. */
export function areaLabel(m2: number): string {
  const n = m2.toLocaleString('de-DE', { maximumSignificantDigits: 2 })
  const s = areaSideCm(m2)
  return `${n} m² (≈ ${s} × ${s} cm)`
}

/** Frost-free days between safe last frost and first frost. */
export function frostFreeDays(c: Climate): number {
  return Math.round((frostDate(c.firstFrost).getTime() - frostDate(c.lastFrost).getTime()) / DAY)
}
