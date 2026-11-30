import Link from 'next/link'
import type { ArtGroup } from '@/lib/types'
import { familyColor } from '@/lib/family-colors'
import { LANES, type LaneKey, artMonths } from './art-months'
import type { Climate } from '@/lib/climate'
import { AdviceBadges } from '@/components/advice/advice-list'

export function MonthLanes({ groups, climate, month, compact = false }: { groups: ArtGroup[]; climate: Climate; month: number; compact?: boolean }) {
  const rows = groups.map((g) => ({ g, m: artMonths(g, climate) }))
  return (
    <div className={'grid gap-3 ' + (compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-4')}>
      {LANES.map((l) => {
        const list = rows.filter((r) => r.m[l.key as LaneKey].includes(month)).sort((a, b) => a.g.art.nameDe.localeCompare(b.g.art.nameDe, 'de'))
        return (
          <section key={l.key} className="rounded-xl border border-border bg-card p-3" style={{ borderTop: `4px solid ${l.color}` }} aria-label={l.label}>
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <span className="size-3 rounded-sm" style={{ background: l.color }} aria-hidden="true" />
              {l.label}
              <span className="ml-auto rounded-full bg-secondary px-2 text-xs font-normal text-muted-foreground">{list.length}</span>
            </h3>
            {list.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">Nichts in diesem Monat.</p>
            ) : (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {list.map(({ g, m }) => (
                  <li key={g.art.art}>
                    <Link
                      href={`/art/${g.art.art}`}
                      title={m.computed ? undefined : 'Nach Tütenangabe verschoben (noch kein Artprofil)'}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-0.5 text-xs transition-colors hover:bg-secondary"
                    >
                      <span className="size-2 rounded-full" style={{ background: familyColor(g.art.family) }} aria-hidden="true" />
                      {g.art.nameDe}
                      {!m.computed && <span aria-hidden="true" className="text-muted-foreground">~</span>}
                      {l.key !== 'harvest' && <AdviceBadges art={g.art} climate={climate} />}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
