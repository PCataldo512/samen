'use client'

import { useMemo, useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { SeedCard } from '@/components/seed-card'
import { EMPTY_FILTERS, SeedFilters, type FilterState } from '@/components/seed-filters'
import { DIFFICULTIES, type Seed } from '@/lib/seeds'

const SORT_OPTIONS = [
  { value: 'name', label: 'Name (A–Z)' },
  { value: 'fastest', label: 'Fastest to harvest' },
  { value: 'easiest', label: 'Easiest first' },
]

function matchesFilters(seed: Seed, f: FilterState) {
  if (f.categories.length && !f.categories.includes(seed.category)) return false
  if (f.sun.length && !f.sun.includes(seed.sun)) return false
  if (f.water.length && !f.water.includes(seed.water)) return false
  if (f.difficulty.length && !f.difficulty.includes(seed.difficulty)) return false
  if (f.seasons.length && !seed.seasons.some((s) => f.seasons.includes(s))) return false
  if (f.heirloomOnly && !seed.heirloom) return false
  return true
}

function matchesQuery(seed: Seed, query: string) {
  if (!query) return true
  const haystack = [
    seed.name,
    seed.variety,
    seed.botanicalName,
    seed.family,
    seed.category,
    seed.description,
    ...seed.companions,
  ]
    .join(' ')
    .toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((term) => haystack.includes(term))
}

export function SeedCatalog({ seeds }: { seeds: Seed[] }) {
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS)
  const [sort, setSort] = useState('name')

  const searched = useMemo(() => seeds.filter((s) => matchesQuery(s, query.trim())), [seeds, query])

  const results = useMemo(() => {
    const list = searched.filter((s) => matchesFilters(s, filters))
    return list.sort((a, b) => {
      if (sort === 'fastest') return a.daysToMaturity[0] - b.daysToMaturity[0]
      if (sort === 'easiest')
        return DIFFICULTIES.indexOf(a.difficulty) - DIFFICULTIES.indexOf(b.difficulty) || a.name.localeCompare(b.name)
      return a.name.localeCompare(b.name)
    })
  }, [searched, filters, sort])

  const counts = useMemo(() => {
    const c: Record<string, number> = {}
    const bump = (k: string) => (c[k] = (c[k] ?? 0) + 1)
    for (const s of searched) {
      bump(`categories:${s.category}`)
      bump(`sun:${s.sun}`)
      bump(`water:${s.water}`)
      bump(`difficulty:${s.difficulty}`)
      s.seasons.forEach((season) => bump(`seasons:${season}`))
    }
    return c
  }, [searched])

  const activeFilters = [
    ...filters.categories,
    ...filters.seasons,
    ...filters.sun,
    ...filters.water,
    ...filters.difficulty,
    ...(filters.heirloomOnly ? ['Heirloom'] : []),
  ]

  function removeChip(value: string) {
    if (value === 'Heirloom') return setFilters({ ...filters, heirloomOnly: false })
    setFilters({
      ...filters,
      categories: filters.categories.filter((v) => v !== value),
      seasons: filters.seasons.filter((v) => v !== value),
      sun: filters.sun.filter((v) => v !== value),
      water: filters.water.filter((v) => v !== value),
      difficulty: filters.difficulty.filter((v) => v !== value),
    })
  }

  function resetAll() {
    setFilters(EMPTY_FILTERS)
    setQuery('')
  }

  return (
    <section id="catalog" aria-labelledby="catalog-heading" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-16 md:px-6">
      <div className="flex flex-col gap-2">
        <h2 id="catalog-heading" className="font-serif text-3xl font-medium tracking-tight">
          The seed drawer
        </h2>
        <p className="leading-relaxed text-muted-foreground">
          Search by common name, variety, botanical name, plant family, or companion plant.
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <label htmlFor="seed-search" className="sr-only">
            Search seeds
          </label>
          <Input
            id="seed-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try “tomato”, “Lamiaceae”, or “basil”…"
            className="h-12 rounded-full bg-card pl-12 text-base"
          />
        </div>
        <div className="flex items-center gap-3">
          <Sheet>
            <SheetTrigger
              render={
                <Button variant="outline" className="h-12 flex-1 rounded-full bg-card px-5 lg:hidden">
                  <SlidersHorizontal className="size-4" aria-hidden="true" />
                  Filters
                  {activeFilters.length > 0 && (
                    <span className="rounded-full bg-primary px-2 text-xs text-primary-foreground">
                      {activeFilters.length}
                    </span>
                  )}
                </Button>
              }
            />
            <SheetContent side="left" className="w-80 overflow-y-auto">
              <SheetHeader>
                <SheetTitle className="font-serif text-xl">Filter seeds</SheetTitle>
              </SheetHeader>
              <div className="px-4 pb-8">
                <SeedFilters filters={filters} onChange={setFilters} counts={counts} />
              </div>
            </SheetContent>
          </Sheet>
          <Select items={SORT_OPTIONS} value={sort} onValueChange={(v) => setSort(v ?? 'name')}>
            <SelectTrigger aria-label="Sort seeds" className="h-12! flex-1 rounded-full bg-card px-5 sm:w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-10 flex gap-10">
        <aside aria-label="Filters" className="hidden w-56 shrink-0 lg:block">
          <div className="sticky top-24">
            <SeedFilters filters={filters} onChange={setFilters} counts={counts} />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="mr-2 text-sm text-muted-foreground" aria-live="polite">
              {results.length} {results.length === 1 ? 'seed' : 'seeds'} found
            </p>
            {activeFilters.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => removeChip(f)}
                className="flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground transition-colors hover:bg-muted"
              >
                {f}
                <X className="size-3" aria-hidden="true" />
                <span className="sr-only">Remove filter</span>
              </button>
            ))}
            {(activeFilters.length > 0 || query) && (
              <button
                type="button"
                onClick={resetAll}
                className="text-xs font-medium text-primary underline-offset-4 hover:underline"
              >
                Clear all
              </button>
            )}
          </div>

          {results.length > 0 ? (
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((seed) => (
                <li key={seed.slug}>
                  <SeedCard seed={seed} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-input bg-card/60 px-6 py-16 text-center">
              <p className="font-serif text-xl">Nothing sprouting here yet.</p>
              <p className="max-w-sm leading-relaxed text-muted-foreground">
                No seeds match your search. Try loosening a filter or searching for something else.
              </p>
              <Button onClick={resetAll} className="mt-2 rounded-full">
                Reset search
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
