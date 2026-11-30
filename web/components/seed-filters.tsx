'use client'

import { useState, type ReactNode } from 'react'
import { cn } from 'cn'
import { areaPerPlant, computeCalendar, type CalendarMonths, type Climate } from '@/lib/climate'
import { MONTHS_DE, SOIL_LABELS, type ArtGroup, type SeedSummary, type SoilType } from '@/lib/types'

export type ExpiredMode = 'alle' | 'nein' | 'ja'
export type SortKey = 'name' | 'ernte' | 'platz'
export type HardyKey = 'empfindlich' | 'hart' | 'sonstige'
export type SoilMode = 'gut' | 'nichtpoor'
export type HeightKey = 'low' | 'mid' | 'high'
export type AreaKey = 'small' | 'mid' | 'large'
export type LocKey = 'outdoor' | 'greenhouse' | 'container'
export type PreKey = 'required' | 'optional' | 'no'

export type Filters = {
  q: string
  family: string[]
  brand: string[]
  soil: SoilType | null
  soilMode: SoilMode
  height: HeightKey[]
  area: AreaKey[]
  loc: LocKey[]
  showIndoor: boolean
  pre: PreKey[]
  sowIn: number[]
  transplant: number[]
  sowOut: number[]
  harvest: number[]
  neighbor: string
  compost: boolean
  compostDiseased: boolean
  hardy: HardyKey[]
  expired: ExpiredMode
  good: boolean
  sort: SortKey
}

export const EMPTY_FILTERS: Filters = {
  q: '', family: [], brand: [], soil: null, soilMode: 'gut', height: [], area: [], loc: [], showIndoor: false, pre: [],
  sowIn: [], transplant: [], sowOut: [], harvest: [], neighbor: '', compost: false, compostDiseased: false,
  hardy: [], expired: 'alle', good: false, sort: 'name',
}

export const HARDY_LABELS: Record<HardyKey, string> = { empfindlich: 'Frostempfindlich', hart: 'Winterhart / frosthart', sonstige: 'Sonstige' }
export const SORT_LABELS: Record<SortKey, string> = { name: 'Name A–Z', ernte: 'Ernte am schnellsten', platz: 'Platzbedarf' }
export const HEIGHT_LABELS: Record<HeightKey, string> = { low: '< 30 cm', mid: '30–100 cm', high: '> 100 cm' }
export const AREA_LABELS: Record<AreaKey, string> = { small: '< 0,1 m²', mid: '0,1–0,5 m²', large: '> 0,5 m²' }
export const LOC_LABELS: Record<LocKey, string> = { outdoor: 'Freiland', greenhouse: 'Gewächshaus', container: 'Kübel' }
export const PRE_LABELS: Record<PreKey, string> = { required: 'muss vorgezogen werden', optional: 'Vorziehen optional', no: 'Direktsaat' }
export const SOIL_MODE_LABELS: Record<SoilMode, string> = { gut: 'nur gut geeignet', nichtpoor: 'ungeeignete ausblenden' }

export function hardyGroup(h: string): HardyKey {
  const s = h.toLowerCase()
  if (/empfindlich/.test(s)) return 'empfindlich'
  if (/frosthart|winterhart|verträgt|vertraegt/.test(s)) return 'hart'
  return 'sonstige'
}

export function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss')
}

export function searchText(g: ArtGroup): string {
  const parts = [g.art.nameDe, g.art.taxon, g.art.family]
  for (const v of g.varieties) {
    parts.push(v.variety)
    for (const p of v.packets) parts.push(p.name, p.brand, p.scientificName, ...p.commonNames.map((c) => c.name))
  }
  return norm(parts.join(' '))
}

export const heightKey = (h: number): HeightKey => (h < 30 ? 'low' : h <= 100 ? 'mid' : 'high')
export const areaKey = (a: number): AreaKey => (a < 0.1 ? 'small' : a <= 0.5 ? 'mid' : 'large')

export const firstPacket = (g: ArtGroup): SeedSummary => g.varieties[0].packets[0]
export const allPackets = (g: ArtGroup): SeedSummary[] => g.varieties.flatMap((v) => v.packets)

export type GroupData = { g: ArtGroup; text: string; cals: CalendarMonths[]; area: number | null }

export function buildData(groups: ArtGroup[], climate: Climate): GroupData[] {
  return groups.map((g) => ({
    g,
    text: searchText(g),
    cals: allPackets(g).map((p) => computeCalendar(p, g.art, climate)),
    area: areaPerPlant(firstPacket(g), g.art),
  }))
}

type Slot = 'family' | 'brand'
export function matches(d: GroupData, f: Filters, bySlug: Map<string, ArtGroup>, skip?: Slot): boolean {
  const { g, text, cals } = d
  const a = g.art
  const packets = allPackets(g)
  if (f.q.trim()) {
    const terms = norm(f.q).split(/\s+/).filter(Boolean)
    if (!terms.every((t) => text.includes(t))) return false
  }
  if (skip !== 'family' && f.family.length && !f.family.includes(a.family)) return false
  if (skip !== 'brand' && f.brand.length && !packets.some((p) => f.brand.includes(p.brand))) return false
  if (a.indoorOnly && !f.showIndoor) return false
  if (f.soil && a.soil) {
    const r = a.soil[f.soil]
    if (f.soilMode === 'gut' ? r !== 'good' : r === 'poor') return false
  }
  if (f.height.length) {
    if (!a.heightCm || !f.height.includes(heightKey(a.heightCm[1]))) return false
  }
  if (f.area.length) {
    if (d.area == null || !f.area.includes(areaKey(d.area))) return false
  }
  if (f.loc.length) {
    if (!a.location || !f.loc.some((k) => a.location![k])) return false
  }
  if (f.pre.length) {
    if (!a.preCultivate || !f.pre.includes(a.preCultivate)) return false
  }
  if (f.sowIn.length && !cals.some((c) => f.sowIn.some((m) => c.sowIndoor.includes(m)))) return false
  if (f.transplant.length && !cals.some((c) => f.transplant.some((m) => c.transplant.includes(m)))) return false
  if (f.sowOut.length && !cals.some((c) => f.sowOut.some((m) => c.sowOutdoor.includes(m)))) return false
  if (f.harvest.length && !cals.some((c) => f.harvest.some((m) => c.harvest.includes(m)))) return false
  if (f.neighbor) {
    const n = bySlug.get(f.neighbor)?.art
    const ok = a.art !== f.neighbor && (a.companionsGood.includes(f.neighbor) || !!n?.companionsGood.includes(a.art))
    if (!ok) return false
  }
  if (f.compost && !(a.compost === 'yes' || a.compost === 'chopped')) return false
  if (f.compostDiseased && !(a.compostDiseased === 'yes' || a.compostDiseased === 'hot_only')) return false
  if (f.hardy.length && !packets.some((p) => f.hardy.includes(hardyGroup(p.hardiness)))) return false
  if (f.expired === 'ja' && !packets.some((p) => p.expired)) return false
  if (f.expired === 'nein' && !packets.some((p) => !p.expired)) return false
  if (f.good && !packets.some((p) => p.quality.schaetzung < 0.3)) return false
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
        active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background hover:bg-muted',
        !active && count === 0 && 'opacity-45',
      )}
    >
      {children}
      {count !== undefined && <span className="tabular-nums opacity-70">{count}</span>}
    </button>
  )
}

function Group({ title, children, hint }: { title: string; children: ReactNode; hint?: string }) {
  return (
    <fieldset className="min-w-0 border-0 p-0">
      <legend className="mb-2 text-sm font-semibold">{title}</legend>
      <div className="flex flex-wrap gap-1.5">{children}</div>
      {hint && <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
    </fieldset>
  )
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[var(--primary)]" />
      {children}
    </label>
  )
}

/** Compact multi-select: top 5 + selected as chips, "alle anzeigen" opens a searchable scroll list. */
function Picker({ title, options, selected, onChange }: {
  title: string
  options: { value: string; count: number }[]
  selected: string[]
  onChange: (v: string[]) => void
}) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const sorted = [...options].sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'de'))
  const top = sorted.slice(0, 5).map((o) => o.value)
  const shown = open
    ? sorted.filter((o) => norm(o.value).includes(norm(q))).sort((a, b) => a.value.localeCompare(b.value, 'de'))
    : sorted.filter((o) => top.includes(o.value) || selected.includes(o.value))
  return (
    <fieldset className="min-w-0 border-0 p-0">
      <legend className="mb-2 text-sm font-semibold">
        {title} {selected.length > 0 && <span className="font-normal text-muted-foreground">({selected.length})</span>}
      </legend>
      {open && (
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`${title} suchen …`}
          aria-label={`${title} suchen`}
          className="mb-2 h-8 w-full rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      )}
      <div className={cn('flex flex-wrap gap-1.5', open && 'max-h-48 overflow-y-auto')}>
        {shown.map((o) => (
          <Chip key={o.value} active={selected.includes(o.value)} onClick={() => onChange(toggle(selected, o.value))}>
            {o.value} <span className="tabular-nums opacity-70">{o.count}</span>
          </Chip>
        ))}
        {open && shown.length === 0 && <span className="text-xs text-muted-foreground">Keine Treffer</span>}
      </div>
      {options.length > 5 && (
        <button type="button" onClick={() => { setOpen(!open); setQ('') }} className="mt-1.5 text-xs font-medium text-primary underline-offset-2 hover:underline">
          {open ? 'weniger anzeigen' : `alle anzeigen (${options.length})`}
        </button>
      )}
    </fieldset>
  )
}

export function SeedFilters({ groups, data, bySlug, filters, onChange }: {
  groups: ArtGroup[]
  data: GroupData[]
  bySlug: Map<string, ArtGroup>
  filters: Filters
  onChange: (f: Filters) => void
}) {
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch })

  // Chip counts: number of results the catalog would show if only this chip's value were selected in its
  // group, with every other active filter applied (facet counts; the group's own selection is replaced).
  const countWith = (patch: Partial<Filters>) => data.reduce((n, d) => n + (matches(d, { ...filters, ...patch }, bySlug) ? 1 : 0), 0)
  const famOpts = [...new Set(groups.map((g) => g.art.family).filter(Boolean))].map((value) => ({ value, count: countWith({ family: [value] }) }))
  const brandOpts = [...new Set(groups.flatMap((g) => allPackets(g).map((p) => p.brand)).filter(Boolean))].map((value) => ({ value, count: countWith({ brand: [value] }) }))
  const arts = groups.map((g) => g.art).sort((a, b) => a.nameDe.localeCompare(b.nameDe, 'de'))
  const nb = filters.neighbor ? arts.find((a) => a.art === filters.neighbor) : null
  const nbName = (slug: string) => groups.find((g) => g.art.art === slug)?.art.nameDe
  const badNames = nb
    ? [...new Set([...nb.companionsBad, ...arts.filter((a) => a.companionsBad.includes(nb.art)).map((a) => a.art)])]
        .map(nbName).filter((x): x is string => !!x)
    : []

  const months = (title: string, key: 'sowIn' | 'transplant' | 'sowOut' | 'harvest') => (
    <Group title={title}>
      {MONTHS_DE.map((m, i) => (
        <Chip key={m} active={filters[key].includes(i + 1)} count={countWith({ [key]: [i + 1] } as Partial<Filters>)} onClick={() => set({ [key]: toggle(filters[key], i + 1) } as Partial<Filters>)}>{m}</Chip>
      ))}
    </Group>
  )

  const multi = <K extends string>(title: string, labels: Record<K, string>, key: 'height' | 'area' | 'loc' | 'pre' | 'hardy', hint?: string) => (
    <Group title={title} hint={hint}>
      {(Object.keys(labels) as K[]).map((k) => {
        const cur = filters[key] as string[]
        return <Chip key={k} active={cur.includes(k)} count={countWith({ [key]: [k] } as Partial<Filters>)} onClick={() => set({ [key]: toggle(cur, k) } as Partial<Filters>)}>{labels[k]}</Chip>
      })}
    </Group>
  )

  return (
    <div className="flex flex-col gap-5">
      <Group title="Mein Boden" hint={filters.soil ? 'Arten ohne Profil bleiben sichtbar (Profil folgt).' : undefined}>
        {(Object.keys(SOIL_LABELS) as SoilType[]).map((s) => (
          <Chip key={s} active={filters.soil === s} count={countWith({ soil: s })} onClick={() => set({ soil: filters.soil === s ? null : s })}>{SOIL_LABELS[s]}</Chip>
        ))}
        {filters.soil && (
          <div className="mt-1 flex w-full flex-wrap gap-1.5">
            {(Object.keys(SOIL_MODE_LABELS) as SoilMode[]).map((m) => (
              <Chip key={m} active={filters.soilMode === m} count={countWith({ soilMode: m })} onClick={() => set({ soilMode: m })}>{SOIL_MODE_LABELS[m]}</Chip>
            ))}
          </div>
        )}
      </Group>
      {multi('Wuchshöhe (max.)', HEIGHT_LABELS, 'height')}
      {multi('Platzbedarf pro Pflanze', AREA_LABELS, 'area')}
      <div className="flex flex-col gap-2">
        {multi('Standort', LOC_LABELS, 'loc')}
        <Check checked={filters.showIndoor} onChange={(v) => set({ showIndoor: v })}>Auch reine Zimmerpflanzen zeigen</Check>
      </div>
      {multi('Vorziehen', PRE_LABELS, 'pre')}
      {months('Aussaat drinnen im Monat', 'sowIn')}
      {months('Auspflanzen im Monat', 'transplant')}
      {months('Direktsaat im Monat', 'sowOut')}
      {months('Ernte im Monat', 'harvest')}
      <div>
        <label htmlFor="nb-select" className="mb-2 block text-sm font-semibold">Gute Nachbarn von …</label>
        <select
          id="nb-select"
          value={filters.neighbor}
          onChange={(e) => set({ neighbor: e.target.value })}
          className="h-9 w-full rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="">egal</option>
          {arts.map((a) => <option key={a.art} value={a.art}>{a.nameDe}</option>)}
        </select>
        {nb && badNames.length > 0 && (
          <p className="mt-1.5 rounded-lg bg-destructive/10 p-2 text-xs text-destructive">
            Schlechte Nachbarn von {nb.nameDe}: {badNames.join(', ')}
          </p>
        )}
      </div>
      <Group title="Kompost">
        <Chip active={filters.compost} count={countWith({ compost: true })} onClick={() => set({ compost: !filters.compost })}>kompostierbar</Chip>
        <Chip active={filters.compostDiseased} count={countWith({ compostDiseased: true })} onClick={() => set({ compostDiseased: !filters.compostDiseased })}>auch krank kompostierbar</Chip>
      </Group>
      <Picker title="Familie" options={famOpts} selected={filters.family} onChange={(family) => set({ family })} />
      <Picker title="Hersteller" options={brandOpts} selected={filters.brand} onChange={(brand) => set({ brand })} />
      {multi('Frosthärte (Tüte)', HARDY_LABELS, 'hardy')}
      <Group title="Datenqualität">
        <Chip active={filters.good} count={countWith({ good: true })} onClick={() => set({ good: !filters.good })}>Nur gut belegt</Chip>
      </Group>
    </div>
  )
}
