import type { SeedRecord } from '@/lib/types'
import { SourceBadge } from './source-badge'

type Def = { key: string; label: string; unit: string; scale: number }

// scale = typical upper bound for the range bar
const DEFS: Def[] = [
  { key: 'temp', label: 'Temperatur', unit: '°C', scale: 45 },
  { key: 'light_lux', label: 'Licht', unit: 'lux', scale: 120000 },
  { key: 'light_mmol', label: 'Licht', unit: 'mmol', scale: 20000 },
  { key: 'env_humid', label: 'Luftfeuchte', unit: '%', scale: 100 },
  { key: 'soil_moist', label: 'Bodenfeuchte', unit: '%', scale: 100 },
  { key: 'soil_ec', label: 'Boden-EC', unit: 'mS/cm', scale: 4 },
]

const fmt = (n: number) => n.toLocaleString('de-DE')

export function Thresholds({ t, sources }: { t: SeedRecord['thresholds']; sources: SeedRecord['sources'] }) {
  const rows = DEFS.map((d) => {
    const rec = t as Record<string, number | null>
    const min = rec[`min_${d.key}`] ?? null
    const max = rec[`max_${d.key}`] ?? null
    if (min == null && max == null) return null
    const src = sources[`thresholds.min_${d.key}`] ?? sources[`thresholds.max_${d.key}`] ?? null
    return { d, min, max, src }
  }).filter((x): x is NonNullable<typeof x> => x !== null)
  if (!rows.length) return null

  return (
    <div className="space-y-4">
      {rows.map(({ d, min, max, src }) => {
        const lo = min ?? 0
        const hi = max ?? d.scale
        const left = Math.min(100, Math.max(0, (lo / d.scale) * 100))
        const width = Math.max(2, Math.min(100 - left, ((hi - lo) / d.scale) * 100))
        const text =
          min != null && max != null
            ? `${fmt(min)} – ${fmt(max)} ${d.unit}`
            : min != null
              ? `ab ${fmt(min)} ${d.unit}`
              : `bis ${fmt(max!)} ${d.unit}`
        return (
          <div key={`${d.key}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
              <span>
                {d.label}
                <SourceBadge kind={src} />
              </span>
              <span className="font-medium tabular-nums">{text}</span>
            </div>
            <div
              className="relative mt-1 h-2 rounded-full bg-muted"
              role="img"
              aria-label={`${d.label}: ${text}`}
            >
              <div className="absolute h-2 rounded-full bg-primary/70" style={{ left: `${left}%`, width: `${width}%` }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}
