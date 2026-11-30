'use client'

import { useState } from 'react'
import Link from 'next/link'
import { cn } from 'cn'
import { areaPerPlant, type CalendarMonths } from '@/lib/climate'
import { familyColor } from '@/lib/family-colors'
import { withBase } from '@/lib/url'
import { useClimate } from '@/components/climate/climate-context'
import { AdviceBadges } from '@/components/advice/advice-list'
import { MONTHS_DE, RATING_LABELS, SOIL_LABELS, type ArtGroup, type Rating, type SoilType } from '@/lib/types'

const ROWS = [
  { key: 'sowIndoor', label: 'Drinnen vorziehen', color: 'var(--cal-indoor, #0ea5e9)' },
  { key: 'transplant', label: 'Auspflanzen', color: 'var(--cal-transplant, #8b5cf6)' },
  { key: 'sowOutdoor', label: 'Direkt säen', color: 'var(--cal-outdoor, #f59e0b)' },
  { key: 'harvest', label: 'Ernte', color: 'var(--cal-harvest, #059669)' },
] as const

function MiniCalendar({ cal }: { cal: CalendarMonths }) {
  const fmt = (ms: number[]) => (ms.length ? ms.map((m) => MONTHS_DE[m - 1]).join(', ') : '–')
  const aria = ROWS.map((r) => `${r.label}: ${fmt(cal[r.key])}`).join('; ')
  return (
    <div role="img" aria-label={aria} title={aria.replaceAll('; ', '\n')}>
      <div className="grid grid-cols-12 gap-px">
        {MONTHS_DE.map((m, i) => (
          <div key={m} className="flex flex-col gap-px">
            {ROWS.map((r) => (
              <div
                key={r.key}
                className={cn('h-1.5 rounded-[1px]', !cal[r.key].includes(i + 1) && 'bg-muted')}
                style={cal[r.key].includes(i + 1) ? { background: r.color } : undefined}
              />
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

const RATING_CLS: Record<Rating, string> = {
  good: 'bg-primary text-primary-foreground',
  ok: 'bg-amber-200 text-amber-950',
  poor: 'bg-muted text-muted-foreground line-through',
}

const num = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2 })

export function ArtCard({ group, cal }: { group: ArtGroup; cal: CalendarMonths }) {
  const { art, varieties } = group
  const { climate } = useClimate()
  const first = varieties[0].packets[0]
  const [imgOk, setImgOk] = useState(!!first.photo)
  const area = areaPerPlant(first, art)
  const color = familyColor(art.family)
  return (
    <article
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground transition-shadow focus-within:ring-3 focus-within:ring-ring/50 hover:shadow-md"
      style={{ borderTop: `4px solid ${color}` }}
    >
      <div className="flex gap-3 p-3 pb-2">
        {imgOk && first.photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={withBase(`/fotos/${first.photo}.jpg`)}
            alt=""
            loading="lazy"
            onError={() => setImgOk(false)}
            className="size-14 shrink-0 rounded-lg object-cover"
          />
        )}
        <div className="min-w-0">
          <h3 className="font-serif text-lg font-medium leading-snug">
            <Link href={`/art/${art.art}`} className="outline-none after:absolute after:inset-0 after:content-[''] group-hover:text-primary">
              {art.nameDe}
            </Link>
          </h3>
          <p className="text-xs italic text-muted-foreground">{art.taxon}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium" style={{ color }}>
            {art.family}
            <AdviceBadges art={art} climate={climate} />
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 px-3 pb-3">
        <p className="text-xs font-medium text-muted-foreground">
          {varieties.length} {varieties.length === 1 ? 'Sorte' : 'Sorten'} · {group.packetCount} {group.packetCount === 1 ? 'Tüte' : 'Tüten'}
        </p>
        <ul className="relative z-10 flex flex-wrap gap-1.5">
          {varieties.map((v) => {
            const exp = v.packets.filter((p) => p.expired).length
            return (
              <li key={v.key}>
                <Link
                  href={`/pflanze/${v.packets[0].id}`}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-xs outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {v.variety}
                  {v.packets.length > 1 && <span className="rounded bg-secondary px-1 text-[10px] font-semibold">×{v.packets.length}</span>}
                  {exp > 0 && (
                    <span className="rounded bg-destructive px-1 text-[10px] font-semibold text-white">
                      abgelaufen{v.packets.length > 1 ? ` ${exp}/${v.packets.length}` : ''}
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>

        <div className="mt-auto flex flex-col gap-2 pt-1">
          <MiniCalendar cal={cal} />
          {art.hasProfile ? (
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>
                {art.heightCm && <>Höhe max. {art.heightCm[1]} cm</>}
                {art.heightCm && area != null && ' · '}
                {area != null && <>{num(area)} m²/Pflanze</>}
              </span>
              {art.soil && (
                <span className="flex gap-0.5" role="img" aria-label={'Boden: ' + (Object.keys(SOIL_LABELS) as SoilType[]).map((s) => `${SOIL_LABELS[s]} ${RATING_LABELS[art.soil![s]]}`).join(', ')}>
                  {(Object.keys(SOIL_LABELS) as SoilType[]).map((s) => (
                    <span key={s} title={`${SOIL_LABELS[s]}: ${RATING_LABELS[art.soil![s]]}`} className={cn('inline-flex size-5 items-center justify-center rounded text-[10px] font-semibold', RATING_CLS[art.soil![s]])}>
                      {SOIL_LABELS[s][0]}
                    </span>
                  ))}
                </span>
              )}
            </div>
          ) : (
            <p className="text-xs italic text-muted-foreground">Profil folgt{area != null && ` · ${num(area)} m²/Pflanze`}</p>
          )}
        </div>
      </div>
    </article>
  )
}
