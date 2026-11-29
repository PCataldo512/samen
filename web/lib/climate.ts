// Climate-dependent calendar computation (pure, client-safe). See data/arten/SCHEMA.md "Climate model".
import type { ArtSummary, SeedSummary, WeekRange } from './types'

export type Climate = {
  id: string
  name: string
  /** "MM-DD" */
  lastFrost: string
  firstFrost: string
  note?: string
}

/** Reference climate: packet months are interpreted as months in this climate. */
export const REFERENCE_CLIMATE: Climate = {
  id: 'nordelsass-7b',
  name: 'Nordelsass (Zone 7b)',
  lastFrost: '05-15',
  firstFrost: '10-20',
  note: 'Letzter Frost zu den Eisheiligen (Mitte Mai), erster Frost ca. Ende Oktober',
}

/** Presets. Add more only with a cited source (see SCHEMA.md). 'custom' is built from user input. */
export const CLIMATE_PRESETS: Climate[] = [REFERENCE_CLIMATE]

export type CalendarMonths = {
  sowIndoor: number[]
  transplant: number[]
  sowOutdoor: number[]
  harvest: number[]
  /** true when computed from the art timing model, false when packet months were shifted */
  computed: boolean
}

const DAY = 86_400_000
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

/** Whole-month shift between a climate and the reference, based on last spring frost. */
export function monthShift(c: Climate): number {
  const diffDays = (frostDate(c.lastFrost).getTime() - frostDate(REFERENCE_CLIMATE.lastFrost).getTime()) / DAY
  return Math.round(diffDays / 30.4)
}

export function computeCalendar(packet: SeedSummary, art: ArtSummary | null, c: Climate): CalendarMonths {
  const shift = monthShift(c)
  const harvest = shiftMonths(packet.harvest, shift)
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
  const last = frostDate(c.lastFrost)
  const first = frostDate(c.firstFrost)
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
