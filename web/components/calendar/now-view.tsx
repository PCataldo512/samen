'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { SeedSummary } from '@/lib/types'
import { MONTHS_DE } from '@/lib/types'
import { KINDS } from './shared'

const MONTHS_LONG = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']

export function NowView({ seeds }: { seeds: SeedSummary[] }) {
  const [month, setMonth] = useState(1)
  useEffect(() => setMonth(new Date().getMonth() + 1), [])

  return (
    <div className="mt-4">
      <div role="group" aria-label="Monat wählen" className="flex flex-wrap gap-1.5">
        {MONTHS_DE.map((m, i) => (
          <button
            key={m}
            type="button"
            onClick={() => setMonth(i + 1)}
            aria-pressed={month === i + 1}
            className={
              'rounded-full border px-3 py-1 text-sm transition-colors ' +
              (month === i + 1
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card hover:bg-secondary')
            }
          >
            {m}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted-foreground" aria-live="polite">Im {MONTHS_LONG[month - 1]}:</p>
      <div className="mt-3 grid gap-4 md:grid-cols-3">
        {KINDS.map((k) => {
          const list = seeds.filter((s) => s[k.key].includes(month))
          return (
            <div key={k.key} className="rounded-xl border border-border bg-card p-4">
              <h3 className="flex items-center gap-2 font-medium">
                <span className={`size-3 rounded-sm ${k.cls}`} aria-hidden="true" />
                {k.label}
                <span className="ml-auto text-sm text-muted-foreground">{list.length}</span>
              </h3>
              {list.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">Nichts in diesem Monat.</p>
              ) : (
                <ul className="mt-2 space-y-1 text-sm">
                  {list.map((s) => (
                    <li key={s.id}>
                      <Link href={`/pflanze/${s.id}`} className="underline-offset-4 hover:underline">
                        {s.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
