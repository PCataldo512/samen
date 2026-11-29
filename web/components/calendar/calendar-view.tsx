'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { ArtGroup } from '@/lib/types'
import { MONTHS_DE } from '@/lib/types'
import { familyColor } from '@/lib/family-colors'
import { useClimate } from '@/components/climate/climate-context'
import { LANES, MONTHS_LONG, artMonths, frostPositions } from '@/components/climate/art-months'
import { MonthLanes } from '@/components/climate/month-lanes'
import { FrostTimeline } from '@/components/climate/frost-timeline'

export function CalendarView({ groups }: { groups: ArtGroup[] }) {
  const { climate } = useClimate()
  const [month, setMonth] = useState(1)
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    const m = new Date().getMonth() + 1
    setNow(m)
    setMonth(m)
  }, [])

  const rows = groups.map((g) => ({ g, m: artMonths(g, climate) }))
  const fams = new Map<string, typeof rows>()
  for (const r of rows) {
    const f = r.g.art.family || 'Ohne Familie'
    fams.set(f, [...(fams.get(f) ?? []), r])
  }
  const families = [...fams.keys()].sort((a, b) => a.localeCompare(b, 'de'))
  const { last, first } = frostPositions(climate)

  return (
    <div>
      <style>{`@media print{header,footer{display:none!important}main{padding:0!important}.cal-scroll{border:0!important}.cal-scroll th,.cal-scroll td{position:static!important}table{font-size:9px}@page{size:A4 landscape;margin:10mm}}`}</style>
      <p className="mt-1 text-sm text-muted-foreground">
        Klima: <strong>{climate.name}</strong> (letzter Frost {climate.lastFrost.split('-').reverse().join('.')}., erster Frost {climate.firstFrost.split('-').reverse().join('.')}.). Mit ~ markierte Arten haben noch kein Profil; ihre Monate sind nach Tütenangabe verschoben.
      </p>

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label="Legende">
        {LANES.map((l) => (
          <li key={l.key} className="flex items-center gap-2">
            <span className="size-3.5 rounded-sm" style={{ background: l.color }} aria-hidden="true" />
            {l.label}
          </li>
        ))}
        <li className="flex items-center gap-2"><span className="size-3.5 rounded-sm bg-[color-mix(in_srgb,var(--cal-outdoor,#4a6b3e)_22%,transparent)] ring-1 ring-border" aria-hidden="true" />Frostfreie Zeit</li>
      </ul>

      <section className="mt-8" aria-labelledby="jetzt">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="jetzt" className="font-serif text-2xl font-semibold">Monatsansicht: {now === null ? '' : MONTHS_LONG[month - 1]}</h2>
          <div className="flex gap-1 print:hidden">
            <button type="button" onClick={() => setMonth((m) => ((m + 10) % 12) + 1)} aria-label="Vorheriger Monat" className="size-9 rounded-full border border-border bg-card hover:bg-secondary">‹</button>
            <button type="button" onClick={() => setMonth((m) => (m % 12) + 1)} aria-label="Nächster Monat" className="size-9 rounded-full border border-border bg-card hover:bg-secondary">›</button>
          </div>
        </div>
        <div className="mt-3 print:hidden"><FrostTimeline climate={climate} month={now === null ? undefined : month} onPick={setMonth} /></div>
        <div className="mt-3 print:hidden"><MonthLanes groups={groups} climate={climate} month={month} /></div>
      </section>

      <section className="mt-12" aria-labelledby="jahr">
        <h2 id="jahr" className="font-serif text-2xl font-semibold">Das ganze Jahr</h2>
        <div className="cal-scroll mt-3 max-h-[75vh] overflow-auto rounded-xl border border-border bg-card print:max-h-none print:overflow-visible">
          <table className="w-full border-separate border-spacing-0 text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 top-0 z-30 min-w-36 border-b border-border bg-card px-3 py-2 text-left font-medium sm:min-w-48">Art</th>
                {MONTHS_DE.map((m, i) => (
                  <th key={m} className={'sticky top-0 z-20 min-w-9 border-b border-border px-1 py-2 text-center font-medium ' + (now === i + 1 ? 'bg-primary/15' : 'bg-card')}>{m}</th>
                ))}
              </tr>
            </thead>
            {families.map((f) => (
              <tbody key={f} className="break-inside-avoid">
                <tr>
                  <th colSpan={13} scope="colgroup" className="sticky left-0 bg-secondary px-3 py-1 text-left font-serif text-sm font-semibold">
                    <span className="mr-2 inline-block size-2.5 rounded-full align-middle" style={{ background: familyColor(f) }} aria-hidden="true" />
                    {f}
                  </th>
                </tr>
                {fams.get(f)!.sort((a, b) => a.g.art.nameDe.localeCompare(b.g.art.nameDe, 'de')).map(({ g, m }) => (
                  <tr key={g.art.art}>
                    <th scope="row" className="sticky left-0 z-10 border-b border-border/60 bg-card px-3 py-1 text-left font-normal">
                      <Link href={`/art/${g.art.art}`} className="underline-offset-4 hover:underline">{g.art.nameDe}</Link>
                      {!m.computed && <span className="text-muted-foreground" title="Noch kein Artprofil: Monate nach Tütenangabe"> ~</span>}
                    </th>
                    {MONTHS_DE.map((mn, i) => {
                      const hit = LANES.filter((l) => m[l.key].includes(i + 1))
                      const idx = i + 0.5
                      const frostFree = idx >= last && idx <= first
                      return (
                        <td key={mn} className={'border-b border-border/60 p-0.5 ' + (frostFree ? 'bg-[color-mix(in_srgb,var(--cal-outdoor,#4a6b3e)_14%,transparent)]' : '')}>
                          <div className="flex h-5 flex-col gap-px" style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
                            {hit.length ? hit.map((h) => <span key={h.key} className="block flex-1 rounded-sm" style={{ background: h.color }} />) : <span className="block flex-1" />}
                          </div>
                          {hit.length > 0 && <span className="sr-only">{mn}: {hit.map((h) => h.label).join(', ')}</span>}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </section>
    </div>
  )
}
