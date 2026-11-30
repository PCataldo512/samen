'use client'
import { adviceFor, type Advice } from '@/lib/advice'
import type { Climate } from '@/lib/climate'
import type { ArtSummary } from '@/lib/types'
import { useClimate } from '@/components/climate/climate-context'
import { AdviceIcon, LEVEL_CLS } from './advice-icons'

/** Advice that is worth a badge in lists (no generic info). */
export function badgeAdvice(art: ArtSummary | null, c: Climate): Advice[] {
  return adviceFor(art, c).filter((a) => a.id !== 'no_climate_data' && a.id !== 'pre_cultivate' && a.id !== 'heat_glass')
}

const LEVEL_LABEL = { info: 'Hinweis', warn: 'Achtung', critical: 'Wichtig' } as const

export function AdviceList({ art, compact = false }: { art: ArtSummary | null; compact?: boolean }) {
  const { climate } = useClimate()
  const list = adviceFor(art, climate)
  if (!list.length) return null
  if (list.length === 1 && list[0].id === 'no_climate_data' && !compact) {
    return <p className="rounded-xl border border-border bg-card px-4 py-2 text-sm text-muted-foreground">{list[0].detail}</p>
  }
  return (
    <section aria-label={`Anbauhinweise für ${climate.name}`} className="space-y-2">
      {!compact && <h2 className="font-serif text-lg font-semibold">Worauf du in {climate.name} achten solltest</h2>}
      <ul className="space-y-2">
        {list.map((a) => (
          <li key={a.id} className={`flex gap-3 rounded-xl border ${compact ? 'px-3 py-2' : 'px-4 py-3'} ${LEVEL_CLS[a.level]}`}>
            <AdviceIcon id={a.id} className="mt-0.5 size-5 shrink-0" />
            <div className="text-sm">
              <p className="font-semibold">
                <span className="sr-only">{LEVEL_LABEL[a.level]}: </span>
                {a.title}
              </p>
              {!(compact && a.id === 'pre_cultivate') && <p className="mt-0.5">{a.detail}</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Small icon badges (cards, lane chips). */
export function AdviceBadges({ art, climate, className = '' }: { art: ArtSummary | null; climate: Climate; className?: string }) {
  const list = badgeAdvice(art, climate)
  if (!list.length) return null
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      {list.map((a) => (
        <span
          key={a.id}
          title={`${a.title}: ${a.detail}`}
          className={`inline-flex size-5 items-center justify-center rounded-full border ${LEVEL_CLS[a.level]}`}
        >
          <AdviceIcon id={a.id} className="size-3" />
          <span className="sr-only">{a.title}</span>
        </span>
      ))}
    </span>
  )
}
