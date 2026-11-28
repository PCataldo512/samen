'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Clock, Sprout } from 'lucide-react'
import { cn } from 'cn'
import { withBase } from '@/lib/url'
import { MONTHS_DE, type SeedSummary } from '@/lib/types'

function MonthStrip({ seed }: { seed: SeedSummary }) {
  const rows = [
    { label: 'Aussaat drinnen', months: seed.sowIndoor, cls: 'bg-sky-500' },
    { label: 'Aussaat draußen', months: seed.sowOutdoor, cls: 'bg-amber-500' },
    { label: 'Ernte', months: seed.harvest, cls: 'bg-emerald-600' },
  ]
  const fmt = (ms: number[]) => (ms.length ? ms.map((m) => MONTHS_DE[m - 1]).join(', ') : 'keine Angabe')
  const aria = rows.map((r) => `${r.label}: ${fmt(r.months)}`).join('; ')
  return (
    <div role="img" aria-label={aria} title={aria.replaceAll('; ', '\n')}>
      <div className="grid grid-cols-12 gap-px">
        {MONTHS_DE.map((m, i) => (
          <div key={m} className="flex flex-col gap-px">
            {rows.map((r) => (
              <div key={r.label} className={cn('h-1.5 rounded-[1px]', r.months.includes(i + 1) ? r.cls : 'bg-muted')} />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-0.5 grid grid-cols-12 text-[9px] leading-none text-muted-foreground" aria-hidden>
        {MONTHS_DE.map((m) => <span key={m} className="text-center">{m[0]}</span>)}
      </div>
    </div>
  )
}

function QualityBar({ q }: { q: SeedSummary['quality'] }) {
  const pct = (v: number) => Math.round(v * 100)
  const title = `Datenquelle: Tüte ${pct(q.tuete)} %, Recherche ${pct(q.recherche)} %, Schätzung ${pct(q.schaetzung)} %`
  return (
    <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted" role="img" aria-label={title} title={title}>
      <div className="bg-primary" style={{ width: `${q.tuete * 100}%` }} />
      <div className="bg-sky-500/80" style={{ width: `${q.recherche * 100}%` }} />
      <div className="bg-amber-400/70" style={{ width: `${q.schaetzung * 100}%` }} />
    </div>
  )
}

export function SeedCard({ seed }: { seed: SeedSummary }) {
  const [imgOk, setImgOk] = useState(!!seed.photo)
  return (
    <Link
      href={`/pflanze/${seed.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground outline-none transition-shadow hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="relative aspect-[4/3] bg-secondary">
        <div className="absolute inset-0 flex items-center justify-center text-primary/40" aria-hidden>
          <Sprout className="size-12" />
        </div>
        {imgOk && seed.photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={withBase(`/fotos/${seed.photo}.jpg`)}
            alt=""
            loading="lazy"
            onError={() => setImgOk(false)}
            className="absolute inset-0 size-full object-cover"
          />
        )}
        <div className="absolute left-2 top-2 flex gap-1.5">
          {seed.expired && (
            <span className="rounded-full bg-destructive px-2 py-0.5 text-xs font-medium text-white">abgelaufen</span>
          )}
        </div>
        {seed.daysToHarvest != null && (
          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium shadow-sm">
            <Clock className="size-3" aria-hidden /> {seed.daysToHarvest} Tage
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div>
          <h3 className="font-serif text-lg font-medium leading-snug group-hover:text-primary">{seed.name}</h3>
          {seed.variety && seed.variety !== seed.name && <p className="text-sm">{seed.variety}</p>}
          <p className="text-xs text-muted-foreground">{seed.brand}</p>
          <p className="text-xs italic text-muted-foreground">{seed.scientificName}</p>
        </div>
        <div className="mt-auto flex flex-col gap-2 pt-1">
          <MonthStrip seed={seed} />
          <QualityBar q={seed.quality} />
        </div>
      </div>
    </Link>
  )
}
