'use client'

import type { ReactNode } from 'react'
import { cn } from 'cn'
import { MONTHS_DE, type SeedSummary } from '@/lib/types'

export type ExpiredMode = 'alle' | 'nein' | 'ja'
export type SortKey = 'name' | 'ernte' | 'hersteller'
export type HardyKey = 'empfindlich' | 'hart' | 'sonstige'

export type Filters = {
  q: string
  family: string[]
  brand: string[]
  sowIn: number[]
  sowOut: number[]
  harvest: number[]
  hardy: HardyKey[]
  expired: ExpiredMode
  good: boolean
  sort: SortKey
}

export const EMPTY_FILTERS: Filters = {
  q: '', family: [], brand: [], sowIn: [], sowOut: [], harvest: [], hardy: [], expired: 'alle', good: false, sort: 'name',
}

export const HARDY_LABELS: Record<HardyKey, string> = {
  empfindlich: 'Frostempfindlich',
  hart: 'Winterhart / frosthart',
  sonstige: 'Sonstige',
}

export const SORT_LABELS: Record<SortKey, string> = {
  name: 'Name A–Z',
  ernte: 'Ernte am schnellsten',
  hersteller: 'Hersteller',
}

export function hardyGroup(h: string): HardyKey {
  const s = h.toLowerCase()
  if (/empfindlich/.test(s)) return 'empfindlich'
  if (/frosthart|winterhart|verträgt|vertraegt/.test(s)) return 'hart'
  return 'sonstige'
}

export function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss')
}

export function searchText(s: SeedSummary): string {
  return norm([s.name, s.variety, s.brand, s.scientificName, s.family, ...s.commonNames.map((c) => c.name)].join(' '))
}

type Group = 'family' | 'brand' | 'sowIn' | 'sowOut' | 'harvest' | 'hardy' | 'expired' | 'good'

/** Does seed s pass all filters except those in `skip`? `text` is the precomputed search text. */
export function matches(s: SeedSummary, text: string, f: Filters, skip?: Group): boolean {
  if (f.q.trim()) {
    const terms = norm(f.q).split(/\s+/).filter(Boolean)
    if (!terms.every((t) => text.includes(t))) return false
  }
  if (skip !== 'family' && f.family.length && !f.family.includes(s.family)) return false
  if (skip !== 'brand' && f.brand.length && !f.brand.includes(s.brand)) return false
  if (skip !== 'sowIn' && f.sowIn.length && !f.sowIn.some((m) => s.sowIndoor.includes(m))) return false
  if (skip !== 'sowOut' && f.sowOut.length && !f.sowOut.some((m) => s.sowOutdoor.includes(m))) return false
  if (skip !== 'harvest' && f.harvest.length && !f.harvest.some((m) => s.harvest.includes(m))) return false
  if (skip !== 'hardy' && f.hardy.length && !f.hardy.includes(hardyGroup(s.hardiness))) return false
  if (skip !== 'expired') {
    if (f.expired === 'ja' && !s.expired) return false
    if (f.expired === 'nein' && s.expired) return false
  }
  if (skip !== 'good' && f.good && !(s.quality.schaetzung < 0.3)) return false
  return true
}

function toggle<T>(arr: T[], v: T): T[] {
  return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]
}

function Chip({ active, onClick, children, count }: { active: boolean; onClick: () => void; children: ReactNode; count?: number }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50',
        active
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-background hover:bg-muted',
        !active && count === 0 && 'opacity-45',
      )}
    >
      {children}
      {count !== undefined && <span className={cn('tabular-nums', active ? 'opacity-80' : 'text-muted-foreground')}>{count}</span>}
    </button>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 border-0 p-0">
      <legend className="mb-2 text-sm font-semibold">{title}</legend>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </fieldset>
  )
}

export function SeedFilters({
  seeds, texts, filters, onChange,
}: {
  seeds: SeedSummary[]
  texts: string[]
  filters: Filters
  onChange: (f: Filters) => void
}) {
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch })

  // counts: seeds matching all other filters, grouped by option
  const count = (skip: Group, pick: (s: SeedSummary) => boolean) => {
    let n = 0
    seeds.forEach((s, i) => { if (pick(s) && matches(s, texts[i], filters, skip)) n++ })
    return n
  }

  const families = [...new Set(seeds.map((s) => s.family).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'de'))
  const brands = [...new Set(seeds.map((s) => s.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'de'))

  const monthGroup = (title: string, key: 'sowIn' | 'sowOut' | 'harvest', field: 'sowIndoor' | 'sowOutdoor' | 'harvest') => (
    <Group title={title}>
      {MONTHS_DE.map((m, i) => (
        <Chip
          key={m}
          active={filters[key].includes(i + 1)}
          onClick={() => set({ [key]: toggle(filters[key], i + 1) } as Partial<Filters>)}
          count={count(key, (s) => s[field].includes(i + 1))}
        >
          {m}
        </Chip>
      ))}
    </Group>
  )

  return (
    <div className="flex flex-col gap-5">
      <Group title="Familie">
        {families.map((f) => (
          <Chip key={f} active={filters.family.includes(f)} onClick={() => set({ family: toggle(filters.family, f) })} count={count('family', (s) => s.family === f)}>
            {f}
          </Chip>
        ))}
      </Group>
      <Group title="Hersteller">
        {brands.map((b) => (
          <Chip key={b} active={filters.brand.includes(b)} onClick={() => set({ brand: toggle(filters.brand, b) })} count={count('brand', (s) => s.brand === b)}>
            {b}
          </Chip>
        ))}
      </Group>
      {monthGroup('Aussaat drinnen im Monat', 'sowIn', 'sowIndoor')}
      {monthGroup('Aussaat draußen im Monat', 'sowOut', 'sowOutdoor')}
      {monthGroup('Ernte im Monat', 'harvest', 'harvest')}
      <Group title="Frosthärte">
        {(Object.keys(HARDY_LABELS) as HardyKey[]).map((k) => (
          <Chip key={k} active={filters.hardy.includes(k)} onClick={() => set({ hardy: toggle(filters.hardy, k) })} count={count('hardy', (s) => hardyGroup(s.hardiness) === k)}>
            {HARDY_LABELS[k]}
          </Chip>
        ))}
      </Group>
      <Group title="Haltbarkeit">
        {([['alle', 'Alle'], ['nein', 'Nicht abgelaufen'], ['ja', 'Abgelaufen']] as const).map(([k, label]) => (
          <Chip
            key={k}
            active={filters.expired === k}
            onClick={() => set({ expired: k })}
            count={count('expired', (s) => (k === 'alle' ? true : k === 'ja' ? s.expired : !s.expired))}
          >
            {label}
          </Chip>
        ))}
      </Group>
      <Group title="Datenqualität">
        <Chip active={filters.good} onClick={() => set({ good: !filters.good })} count={count('good', (s) => s.quality.schaetzung < 0.3)}>
          Nur gut belegt
        </Chip>
      </Group>
    </div>
  )
}
