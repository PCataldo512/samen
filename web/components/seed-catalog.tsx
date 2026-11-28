'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { MONTHS_DE, type SeedSummary } from '@/lib/types'
import { SeedCard } from './seed-card'
import {
  EMPTY_FILTERS, HARDY_LABELS, SORT_LABELS, SeedFilters, matches, searchText,
  type ExpiredMode, type Filters, type HardyKey, type SortKey,
} from './seed-filters'

const list = (s: string | null) => (s ? s.split(',').filter(Boolean) : [])
const months = (s: string | null) => list(s).map(Number).filter((n) => n >= 1 && n <= 12)

function parse(search: string): Filters {
  const p = new URLSearchParams(search)
  const sort = p.get('sort') as SortKey
  const exp = p.get('abgelaufen') as ExpiredMode
  return {
    q: p.get('q') ?? '',
    family: list(p.get('familie')),
    brand: list(p.get('hersteller')),
    sowIn: months(p.get('drinnen')),
    sowOut: months(p.get('draussen')),
    harvest: months(p.get('ernte')),
    hardy: list(p.get('frost')).filter((k): k is HardyKey => k in HARDY_LABELS),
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
  if (f.sowIn.length) p.set('drinnen', f.sowIn.join(','))
  if (f.sowOut.length) p.set('draussen', f.sowOut.join(','))
  if (f.harvest.length) p.set('ernte', f.harvest.join(','))
  if (f.hardy.length) p.set('frost', f.hardy.join(','))
  if (f.expired !== 'alle') p.set('abgelaufen', f.expired)
  if (f.good) p.set('gut', '1')
  if (f.sort !== 'name') p.set('sort', f.sort)
  return p.toString()
}

export function SeedCatalog({ seeds }: { seeds: SeedSummary[] }) {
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

  const texts = useMemo(() => seeds.map(searchText), [seeds])

  const results = useMemo(() => {
    const out = seeds.filter((s, i) => matches(s, texts[i], filters))
    const byName = (a: SeedSummary, b: SeedSummary) => a.name.localeCompare(b.name, 'de')
    if (filters.sort === 'name') out.sort(byName)
    else if (filters.sort === 'hersteller') out.sort((a, b) => a.brand.localeCompare(b.brand, 'de') || byName(a, b))
    else
      out.sort((a, b) => {
        const x = a.daysToHarvest ?? Infinity
        const y = b.daysToHarvest ?? Infinity
        return x === y ? byName(a, b) : x - y
      })
    return out
  }, [seeds, texts, filters])

  const reset = () => setFilters({ ...EMPTY_FILTERS, sort: filters.sort })
  const set = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }))

  const active: { key: string; label: string; remove: () => void }[] = []
  filters.family.forEach((v) => active.push({ key: `f-${v}`, label: v, remove: () => set({ family: filters.family.filter((x) => x !== v) }) }))
  filters.brand.forEach((v) => active.push({ key: `b-${v}`, label: v, remove: () => set({ brand: filters.brand.filter((x) => x !== v) }) }))
  filters.sowIn.forEach((m) => active.push({ key: `si-${m}`, label: `Drinnen säen: ${MONTHS_DE[m - 1]}`, remove: () => set({ sowIn: filters.sowIn.filter((x) => x !== m) }) }))
  filters.sowOut.forEach((m) => active.push({ key: `so-${m}`, label: `Draußen säen: ${MONTHS_DE[m - 1]}`, remove: () => set({ sowOut: filters.sowOut.filter((x) => x !== m) }) }))
  filters.harvest.forEach((m) => active.push({ key: `h-${m}`, label: `Ernte: ${MONTHS_DE[m - 1]}`, remove: () => set({ harvest: filters.harvest.filter((x) => x !== m) }) }))
  filters.hardy.forEach((k) => active.push({ key: `fr-${k}`, label: HARDY_LABELS[k], remove: () => set({ hardy: filters.hardy.filter((x) => x !== k) }) }))
  if (filters.expired !== 'alle') active.push({ key: 'exp', label: filters.expired === 'ja' ? 'Abgelaufen' : 'Nicht abgelaufen', remove: () => set({ expired: 'alle' }) })
  if (filters.good) active.push({ key: 'good', label: 'Nur gut belegt', remove: () => set({ good: false }) })
  const hasAny = active.length > 0 || filters.q.trim() !== ''

  const panel = <SeedFilters seeds={seeds} texts={texts} filters={filters} onChange={setFilters} />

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
            placeholder="Suche nach Name, Sorte, Hersteller, botanischem Namen …"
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
                <SheetDescription>{results.length} von {seeds.length} Samen</SheetDescription>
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
            <h2 className="mr-2 text-sm font-semibold" aria-live="polite">{results.length} von {seeds.length} Samen</h2>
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
              <p className="font-serif text-xl">Keine Samen gefunden</p>
              <p className="mt-1 text-sm text-muted-foreground">Mit den aktuellen Suchbegriffen und Filtern gibt es keine Treffer.</p>
              <Button className="mt-4" onClick={() => setFilters({ ...EMPTY_FILTERS, sort: filters.sort })}>Filter zurücksetzen</Button>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((s) => (
                <li key={s.id}><SeedCard seed={s} /></li>
              ))}
            </ul>
          )}
          <p className="mt-6 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span><span className="mr-1 inline-block size-2 rounded-sm bg-sky-500" />Aussaat drinnen</span>
            <span><span className="mr-1 inline-block size-2 rounded-sm bg-amber-500" />Aussaat draußen</span>
            <span><span className="mr-1 inline-block size-2 rounded-sm bg-emerald-600" />Ernte</span>
            <span>Balken unten: Datenquelle (Tüte / Recherche / Schätzung)</span>
          </p>
        </div>
      </div>
    </section>
  )
}
