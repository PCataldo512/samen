'use client'
import { useEffect, useState } from 'react'
import type { ArtGroup } from '@/lib/types'
import { useClimate } from './climate-context'
import { MONTHS_LONG } from './art-months'
import { MonthLanes } from './month-lanes'
import { FrostTimeline } from './frost-timeline'
import { ClimateBanner } from './climate-banner'

export function ThisMonth({ groups }: { groups: ArtGroup[] }) {
  const { climate } = useClimate()
  const [now, setNow] = useState<number | null>(null)
  const [month, setMonth] = useState(1)
  useEffect(() => {
    const m = new Date().getMonth() + 1
    setNow(m)
    setMonth(m)
  }, [])
  const step = (d: number) => setMonth((m) => ((m - 1 + d + 12) % 12) + 1)

  return (
    <section aria-labelledby="this-month" className="mx-auto max-w-6xl px-4 py-8 md:px-6">
      <ClimateBanner />
      <div className="rounded-2xl border border-border bg-gradient-to-b from-secondary/60 to-card p-4 md:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h2 id="this-month" className="font-serif text-2xl font-semibold">Was ist jetzt dran?</h2>
            <p className="text-sm text-muted-foreground">Für dein Klima: {climate.name}</p>
          </div>
          <div className="ml-auto flex items-center gap-1" role="group" aria-label="Monat wählen">
            <button type="button" onClick={() => step(-1)} aria-label="Vorheriger Monat" className="size-9 rounded-full border border-border bg-card text-lg hover:bg-secondary">‹</button>
            <span className="min-w-28 text-center font-serif text-lg font-semibold" aria-live="polite">
              {now === null ? '' : MONTHS_LONG[month - 1]}
              {now !== null && month === now && <span className="block text-[10px] font-sans font-normal uppercase tracking-wide text-primary">jetzt</span>}
            </span>
            <button type="button" onClick={() => step(1)} aria-label="Nächster Monat" className="size-9 rounded-full border border-border bg-card text-lg hover:bg-secondary">›</button>
          </div>
        </div>
        <div className="mt-4">
          <FrostTimeline climate={climate} month={now === null ? undefined : month} onPick={setMonth} />
        </div>
        <div className="mt-4">
          <MonthLanes groups={groups} climate={climate} month={month} compact />
        </div>
      </div>
    </section>
  )
}
