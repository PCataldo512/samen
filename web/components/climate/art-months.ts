// Helpers: per-art activity months in a given climate (union over the art's packets).
import { computeCalendar, frostDate, type CalendarMonths, type Climate } from '@/lib/climate'
import type { ArtGroup } from '@/lib/types'

export const LANES = [
  { key: 'sowIndoor', label: 'Drinnen vorziehen', short: 'Vorziehen', color: 'var(--cal-indoor, #e2a93b)' },
  { key: 'transplant', label: 'Auspflanzen', short: 'Auspflanzen', color: 'var(--cal-transplant, #3f8f8f)' },
  { key: 'sowOutdoor', label: 'Direkt säen', short: 'Direktsaat', color: 'var(--cal-outdoor, #4a6b3e)' },
  { key: 'harvest', label: 'Ernten', short: 'Ernte', color: 'var(--cal-harvest, #c2562f)' },
] as const
export type LaneKey = (typeof LANES)[number]['key']

export const MONTHS_LONG = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']

const uniq = (a: number[]) => [...new Set(a)].sort((x, y) => x - y)

export function artMonths(g: ArtGroup, c: Climate): CalendarMonths {
  const out: CalendarMonths = { sowIndoor: [], transplant: [], sowOutdoor: [], harvest: [], computed: false }
  for (const p of g.varieties.flatMap((v) => v.packets)) {
    const m = computeCalendar(p, g.art, c)
    out.sowIndoor.push(...m.sowIndoor)
    out.transplant.push(...m.transplant)
    out.sowOutdoor.push(...m.sowOutdoor)
    out.harvest.push(...m.harvest)
    out.computed = m.computed
  }
  return {
    sowIndoor: uniq(out.sowIndoor),
    transplant: uniq(out.transplant),
    sowOutdoor: uniq(out.sowOutdoor),
    harvest: uniq(out.harvest),
    computed: out.computed,
  }
}

/** Frost-free season as fractional positions 0..12 (month units) for drawing bands/markers. */
export function frostPositions(c: Climate) {
  const pos = (mmdd: string) => {
    const d = frostDate(mmdd)
    return d.getUTCMonth() + (d.getUTCDate() - 1) / 30.4
  }
  return { last: pos(c.lastFrost), first: pos(c.firstFrost) }
}

export function fmtMmdd(mmdd: string) {
  const d = frostDate(mmdd)
  return d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', timeZone: 'UTC' })
}

export function useRows(groups: ArtGroup[], c: Climate) {
  return groups.map((g) => ({ g, m: artMonths(g, c) }))
}
