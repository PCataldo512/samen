'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { MONTHS_DE, SOIL_LABELS, type ArtGroup, type SoilType } from '@/lib/types'
import { useClimate } from '@/components/climate/climate-context'
import { ArtCard } from './art-card'
import {
  AREA_LABELS, EMPTY_FILTERS, HARDY_LABELS, HEIGHT_LABELS, LOC_LABELS, PRE_LABELS, SORT_LABELS, SOIL_MODE_LABELS, SeedFilters, allPackets, buildData, matches,
  type AreaKey, type ExpiredMode, type Filters, type HardyKey, type HeightKey, type LocKey, type PreKey, type SoilMode, type SortKey,
} from './seed-filters'

const list = (s: string | null) => (s ? s.split(',').filter(Boolean) : [])
const months = (s: string | null) => list(s).map(Number).filter((n) => n >= 1 && n <= 12)

const pick = <T extends string>(s: string | null, labels: Record<T, string>) => list(s).filter((k): k is T => k in labels)

function parse(search: string): Filters {
  const p = new URLSearchParams(search)
  const sort = p.get('sort') as SortKey
  const exp = p.get('abgelaufen') as ExpiredMode
  const soil = p.get('boden') as SoilType
  return {
    q: p.get('q') ?? '',
    family: list(p.get('familie')),
    brand: list(p.get('hersteller')),
    soil: soil in SOIL_LABELS ? soil : null,
    soilMode: p.get('bodenmodus') === 'nichtpoor' ? 'nichtpoor' : 'gut',
    height: pick<HeightKey>(p.get('hoehe'), HEIGHT_LABELS),
    area: pick<AreaKey>(p.get('platz'), AREA_LABELS),
    loc: pick<LocKey>(p.get('standort'), LOC_LABELS),
    showIndoor: p.get('zimmer') === '1',
    pre: pick<PreKey>(p.get('vorziehen'), PRE_LABELS),
    sowIn: months(p.get('drinnen')),
    transplant: months(p.get('auspflanzen')),
    sowOut: months(p.get('draussen')),
    harvest: months(p.get('ernte')),
    neighbor: p.get('nachbar') ?? '',
    compost: p.get('kompost') === '1',
    compostDiseased: p.get('kompostkrank') === '1',
    hardy: pick<HardyKey>(p.get('frost'), HARDY_LABELS),
    expired: exp === 'ja' || exp === 'nein' ? exp : 'alle',
    good: p.get('gut') === '1',
    sort: sort in SORT_LABELS ? sort : 'name',
  }
}

function serialize(f: Filters): string {
  const p = new URLSearchParams()
  if (f.q.trim()) p.set('q', f.q)
  if (f.family.length) p.set('familie', f.family.join(','))
  if (f.brand.length) p.set('hersteller', f.brand.join(','))
  if (f.soil) { p.set('boden', f.soil); if (f.soilMode !== 'gut') p.set('bodenmodus', f.soilMode) }
  if (f.height.length) p.set('hoehe', f.height.join(','))
  if (f.area.length) p.set('platz', f.area.join(','))
  if (f.loc.length) p.set('standort', f.loc.join(','))
  if (f.showIndoor) p.set('zimmer', '1')
  if (f.pre.length) p.set('vorziehen', f.pre.join(','))
  if (f.sowIn.length) p.set('drinnen', f.sowIn.join(','))
  if (f.transplant.length) p.set('auspflanzen', f.transplant.join(','))
  if (f.sowOut.length) p.set('draussen', f.sowOut.join(','))
  if (f.harvest.length) p.set('ernte', f.harvest.join(','))
  if (f.neighbor) p.set('nachbar', f.neighbor)
  if (f.compost) p.set('kompost', '1')
  if (f.compostDiseased) p.set('kompostkrank', '1')
  if (f.hardy.length) p.set('frost', f.hardy.join(','))
  if (f.expired !== 'alle') p.set('abgelaufen', f.expired)
  if (f.good) p.set('gut', '1')
  if (f.sort !== 'name') p.set('sort', f.sort)
  return p.toString()
}

export function SeedCatalog({ groups }: { groups: ArtGroup[] }) {
  const { climate } = useClimate()
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const ready = useRef(false)

  useEffect(() => {
    setFilters(parse(window.location.search))
    ready.current = true
  }, [])

  useEffect(() => {
    if (!ready.current) return
    const qs = serialize(filters)
    const url = window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash
    window.history.replaceState(null, '', url)
  }, [filters])

  const data = useMemo(() => buildData(groups, climate), [groups, climate])
  const bySlug = useMemo(() => new Map(groups.map((g) => [g.art.art, g])), [groups])

  const results = useMemo(() => {
    const out = data.filter((d) => matches(d, filters, bySlug))
    const byName = (a: (typeof data)[number], b: (typeof data)[number]) => a.g.art.nameDe.localeCompare(b.g.art.nameDe, 'de')
    if (filters.sort === 'name') out.sort(byName)
    else if (filters.sort === 'platz')
      out.sort((a, b) => (a.area ?? Infinity) - (b.area ?? Infinity) || byName(a, b))
    else {
      const days = (d: (typeof data)[number]) => Math.min(...allPackets(d.g).map((p) => p.daysToHarvest ?? Infinity))
      out.sort((a, b) => days(a) - days(b) || byName(a, b))
    }
    return out
  }, [data, bySlug, filters])

  const reset = () => setFilters({ ...EMPTY_FILTERS, sort: filters.sort })
  const set = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }))

  const active: { key: string; label: string; remove: () => void }[] = []
  const add = (key: string, label: string, remove: () => void) => active.push({ key, label, remove })
  filters.family.forEach((v) => add(`f-${v}`, v, () => set({ family: filters.family.filter((x) => x !== v) })))
  filters.brand.forEach((v) => add(`b-${v}`, v, () => set({ brand: filters.brand.filter((x) => x !== v) })))
  if (filters.soil) add('soil', `Boden: ${SOIL_LABELS[filters.soil]} (${SOIL_MODE_LABELS[filters.soilMode]})`, () => set({ soil: null }))
  filters.height.forEach((v) => add(`h-${v}`, `Höhe ${HEIGHT_LABELS[v]}`, () => set({ height: filters.height.filter((x) => x !== v) })))
  filters.area.forEach((v) => add(`a-${v}`, `Platz ${AREA_LABELS[v]}`, () => set({ area: filters.area.filter((x) => x !== v) })))
  filters.loc.forEach((v) => add(`l-${v}`, LOC_LABELS[v], () => set({ loc: filters.loc.filter((x) => x !== v) })))
  if (filters.showIndoor) add('zimmer', 'Inkl. Zimmerpflanzen', () => set({ showIndoor: false }))
  filters.pre.forEach((v) => add(`p-${v}`, PRE_LABELS[v], () => set({ pre: filters.pre.filter((x) => x !== v) })))
  filters.sowIn.forEach((m) => add(`si-${m}`, `Drinnen säen: ${MONTHS_DE[m - 1]}`, () => set({ sowIn: filters.sowIn.filter((x) => x !== m) })))
  filters.transplant.forEach((m) => add(`tp-${m}`, `Auspflanzen: ${MONTHS_DE[m - 1]}`, () => set({ transplant: filters.transplant.filter((x) => x !== m) })))
  filters.sowOut.forEach((m) => add(`so-${m}`, `Direktsaat: ${MONTHS_DE[m - 1]}`, () => set({ sowOut: filters.sowOut.filter((x) => x !== m) })))
  filters.harvest.forEach((m) => add(`hv-${m}`, `Ernte: ${MONTHS_DE[m - 1]}`, () => set({ harvest: filters.harvest.filter((x) => x !== m) })))
  if (filters.neighbor) add('nb', `Nachbar von ${bySlug.get(filters.neighbor)?.art.nameDe ?? filters.neighbor}`, () => set({ neighbor: '' }))
  if (filters.compost) add('kp', 'kompostierbar', () => set({ compost: false }))
  if (filters.compostDiseased) add('kpk', 'krank kompostierbar', () => set({ compostDiseased: false }))
  filters.hardy.forEach((k) => add(`fr-${k}`, HARDY_LABELS[k], () => set({ hardy: filters.hardy.filter((x) => x !== k) })))
  if (filters.expired !== 'alle') add('exp', filters.expired === 'ja' ? 'Abgelaufen' : 'Nicht abgelaufen', () => set({ expired: 'alle' }))
  if (filters.good) add('good', 'Nur gut belegt', () => set({ good: false }))
  const hasAny = active.length > 0 || filters.q.trim() !== ''

  const panel = <SeedFilters groups={groups} filters={filters} onChange={setFilters} />

  return (
    <section id="catalog" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-8 md:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <label htmlFor="seed-search" className="sr-only">Samen durchsuchen</label>
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            id="seed-search"
            type="search"
            value={filters.q}
            onChange={(e) => set({ q: e.target.value })}
            placeholder="Suche nach Art, Sorte, Hersteller, botanischem Namen …"
            className="h-10 pl-8"
          />
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="seed-sort" className="text-sm text-muted-foreground">Sortierung</label>
          <select
            id="seed-sort"
            value={filters.sort}
            onChange={(e) => set({ sort: e.target.value as SortKey })}
            className="h-10 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => <option key={k} value={k}>{SORT_LABELS[k]}</option>)}
          </select>
          <Sheet>
            <SheetTrigger render={<Button variant="outline" className="h-10 lg:hidden" />}>
              <SlidersHorizontal aria-hidden /> Filter{active.length > 0 && ` (${active.length})`}
            </SheetTrigger>
            <SheetContent side="left" className="overflow-y-auto">
              <SheetHeader>
                <SheetTitle>Filter</SheetTitle>
                <SheetDescription>{results.length} von {groups.length} Arten</SheetDescription>
              </SheetHeader>
              <div className="px-4 pb-6">
                {panel}
                <Button variant="outline" className="mt-5 w-full" onClick={reset} disabled={!hasAny}>Filter zurücksetzen</Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[18rem_1fr]">
        <aside className="hidden lg:block" aria-label="Filter">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-2">
            {panel}
          </div>
        </aside>

        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 className="mr-2 text-sm font-semibold" aria-live="polite">{results.length} von {groups.length} Arten</h2>
            {active.map((a) => (
              <button
                key={a.key}
                type="button"
                onClick={a.remove}
                aria-label={`Filter entfernen: ${a.label}`}
                className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground outline-none hover:bg-secondary/70 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {a.label} <X className="size-3" aria-hidden />
              </button>
            ))}
            {hasAny && (
              <Button variant="ghost" size="sm" onClick={reset}>Filter zurücksetzen</Button>
            )}
          </div>

          {results.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-10 text-center">
              <p className="font-serif text-xl">Keine Arten gefunden</p>
              <p className="mt-1 text-sm text-muted-foreground">Mit den aktuellen Suchbegriffen und Filtern gibt es keine Treffer.</p>
              <Button className="mt-4" onClick={() => setFilters({ ...EMPTY_FILTERS, sort: filters.sort })}>Filter zurücksetzen</Button>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {results.map((d) => (
                <li key={d.g.art.art}><ArtCard group={d.g} cal={d.cals[0]} /></li>
              ))}
            </ul>
          )}
          <p className="mt-6 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span><span className="mr-1 inline-block size-2 rounded-sm" style={{ background: 'var(--cal-indoor, #0ea5e9)' }} />Drinnen vorziehen</span>
            <span><span className="mr-1 inline-block size-2 rounded-sm" style={{ background: 'var(--cal-transplant, #8b5cf6)' }} />Auspflanzen</span>
            <span><span className="mr-1 inline-block size-2 rounded-sm" style={{ background: 'var(--cal-outdoor, #f59e0b)' }} />Direkt säen</span>
            <span><span className="mr-1 inline-block size-2 rounded-sm" style={{ background: 'var(--cal-harvest, #059669)' }} />Ernte</span>
            <span>Kalender für {climate.name}</span>
          </p>
        </div>
      </div>
    </section>
  )
}
