'use client'
import { useEffect, useId, useRef, useState } from 'react'
import { PRESET_RULE, uncertainHint, type Climate } from '@/lib/climate'
import { useClimate } from './climate-context'
import { fmtMmdd } from './art-months'

const toInput = (mmdd: string) => `2025-${mmdd}`
const fromInput = (v: string) => v.slice(5)
const num = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 })
const parseNum = (s: string) => {
  const v = parseFloat(s.replace(',', '.'))
  return Number.isFinite(v) ? v : null
}

export function climateLine(c: Climate) {
  return `letzter Frost ~ ${fmtMmdd(c.lastFrost)} · erster Frost ~ ${fmtMmdd(c.firstFrost)}${c.july_mean_c != null ? ` · Juli Ø ${num(c.july_mean_c)} °C` : ''}`
}

function Sources({ c }: { c: Climate }) {
  const entries = Object.entries(c.sources ?? {})
  return (
    <div className="mt-1 rounded-md border border-border bg-background p-2 text-xs">
      <p className="font-medium">Woher kommen die Werte?</p>
      {uncertainHint(c) && <p className="mt-1 text-amber-700 dark:text-amber-400">Hinweis: {uncertainHint(c)}.</p>}
      {PRESET_RULE && <p className="mt-1 text-muted-foreground">{PRESET_RULE}</p>}
      {entries.length === 0 ? (
        <p className="mt-1 text-muted-foreground">Keine Quellen hinterlegt.</p>
      ) : (
        <ul className="mt-1 space-y-1.5">
          {entries.map(([field, list]) => (
            <li key={field}>
              <span className="font-medium">{field}</span>
              {list.map((s, i) => (
                <div key={i} className="text-muted-foreground">
                  {s.quote && <q>{s.quote}</q>}{' '}
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">{new URL(s.url, 'https://x').hostname.replace(/^www\./, '')}</a>
                </div>
              ))}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function ClimateSelect() {
  const { climate, setClimate, presets, selectorOpen: open, setSelectorOpen: setOpen, greenhouse, setGreenhouse } = useClimate()
  const [last, setLast] = useState(climate.lastFrost)
  const [first, setFirst] = useState(climate.firstFrost)
  const [july, setJuly] = useState(climate.id === 'custom' && climate.july_mean_c != null ? String(climate.july_mean_c) : '')
  const [winter, setWinter] = useState(climate.id === 'custom' && climate.winter_min_c != null ? String(climate.winter_min_c) : '')
  const [info, setInfo] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const panelId = useId()

  useEffect(() => {
    setLast(climate.lastFrost)
    setFirst(climate.firstFrost)
  }, [climate])
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, setOpen])

  const applyCustom = (l: string, f: string, j: string, w: string) => {
    if (!/^\d\d-\d\d$/.test(l) || !/^\d\d-\d\d$/.test(f)) return
    setClimate({ id: 'custom', name: 'Eigenes Klima', lastFrost: l, firstFrost: f, july_mean_c: parseNum(j), winter_min_c: parseNum(w) })
  }
  const field = 'mt-1 w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm'

  // group presets by country, keeping first-seen order
  const groups = new Map<string, Climate[]>()
  for (const p of presets) groups.set(p.country ?? 'Weitere', [...(groups.get(p.country ?? 'Weitere') ?? []), p])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex max-w-44 items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-sm hover:bg-secondary sm:max-w-60"
      >
        <span aria-hidden="true">❄</span>
        <span className="sr-only">Klima:</span>
        <span className="truncate">{climate.name}</span>
        {greenhouse && <span title="mit unbeheiztem Gewächshaus" aria-label="mit Gewächshaus">⌂</span>}
        <span aria-hidden="true" className="text-xs">▾</span>
      </button>
      {open && (
        <div id={panelId} role="dialog" aria-label="Klima wählen" className="fixed inset-x-3 top-16 z-50 max-h-[80vh] overflow-y-auto rounded-xl border border-border bg-card p-3 shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96">
          <label className={'mb-3 flex cursor-pointer items-start gap-2 rounded-lg border p-2 text-sm ' + (greenhouse ? 'border-primary bg-secondary' : 'border-border')}>
            <input type="checkbox" className="mt-0.5 size-4 accent-[var(--primary)]" checked={greenhouse} onChange={(e) => setGreenhouse(e.target.checked)} />
            <span>
              <span className="font-medium">Ich habe ein unbeheiztes Gewächshaus / einen Folientunnel</span>
              <span className="block text-xs text-muted-foreground">
                Kalender für passende Arten im Frühjahr ca. 4 Wochen früher und im Herbst ca. 4 Wochen länger (Schätzung nach{' '}
                <a href="https://extension.psu.edu/high-tunnel-production" target="_blank" rel="noopener noreferrer" className="underline">Penn State Extension</a>
                : 4–6 Wochen). Kühle Kulturen bekommen einen Hitzehinweis für den Sommer.
              </span>
            </span>
          </label>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Wo gärtnerst du?</p>
          {[...groups.entries()].map(([country, list]) => (
            <div key={country} className="mt-2" role="group" aria-label={country}>
              <p className="px-2 text-xs font-semibold text-primary">{country}</p>
              <ul className="mt-0.5 space-y-0.5">
                {list.map((p) => (
                  <li key={p.id}>
                    <div className={'flex items-start gap-1 rounded-md hover:bg-secondary ' + (climate.id === p.id ? 'bg-secondary' : '')}>
                      <button
                        type="button"
                        aria-pressed={climate.id === p.id}
                        onClick={() => {
                          setClimate(p)
                          setOpen(false)
                        }}
                        className="min-w-0 flex-1 px-2 py-1.5 text-left text-sm"
                      >
                        <span className={climate.id === p.id ? 'font-medium' : ''}>{p.region ?? p.name}</span>
                        {(p.station || p.zone) && (
                          <span className="block text-xs text-muted-foreground">{[p.station, p.zone && `Zone ${p.zone}`].filter(Boolean).join(' · ')}</span>
                        )}
                        <span className="block text-xs text-muted-foreground">{climateLine(p)}</span>
                        {uncertainHint(p) && <span className="block text-xs text-amber-700 dark:text-amber-400">{uncertainHint(p)}</span>}
                      </button>
                      <button
                        type="button"
                        aria-expanded={info === p.id}
                        aria-label={`Woher kommen die Werte für ${p.name}?`}
                        title="Woher kommen die Werte?"
                        onClick={() => setInfo(info === p.id ? null : p.id)}
                        className="mt-1.5 size-6 shrink-0 rounded-full border border-border text-xs text-muted-foreground hover:bg-background"
                      >
                        i
                      </button>
                    </div>
                    {info === p.id && <Sources c={p} />}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <fieldset className={'mt-3 rounded-lg border p-2 ' + (climate.id === 'custom' ? 'border-primary' : 'border-border')}>
            <legend className="px-1 text-sm font-medium">Eigenes Klima</legend>
            <label className="block text-xs">
              Sicherer letzter Frost (z. B. Eisheilige)
              <input type="date" className={field} value={toInput(last)} onChange={(e) => e.target.value && (setLast(fromInput(e.target.value)), applyCustom(fromInput(e.target.value), first, july, winter))} />
            </label>
            <label className="mt-2 block text-xs">
              Erster Herbstfrost
              <input type="date" className={field} value={toInput(first)} onChange={(e) => e.target.value && (setFirst(fromInput(e.target.value)), applyCustom(last, fromInput(e.target.value), july, winter))} />
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <label className="block text-xs">
                Juli-Mitteltemperatur (°C, optional)
                <input type="text" inputMode="decimal" placeholder="z. B. 19,5" className={field} value={july} onChange={(e) => (setJuly(e.target.value), applyCustom(last, first, e.target.value, winter))} />
              </label>
              <label className="block text-xs">
                Wintertief (°C, optional)
                <input type="text" inputMode="decimal" placeholder="z. B. -15" className={field} value={winter} onChange={(e) => (setWinter(e.target.value), applyCustom(last, first, july, e.target.value))} />
              </label>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Mit Juli-Mittel und Wintertief erscheinen zusätzlich Hinweise zu Gewächshaus und Winterschutz. Das Jahr bei den Frostdaten wird ignoriert.</p>
          </fieldset>
        </div>
      )}
    </div>
  )
}
