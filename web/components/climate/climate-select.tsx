'use client'
import { useEffect, useId, useRef, useState } from 'react'
import { useClimate } from './climate-context'

const toInput = (mmdd: string) => `2025-${mmdd}`
const fromInput = (v: string) => v.slice(5)

export function ClimateSelect() {
  const { climate, setClimate, presets } = useClimate()
  const [open, setOpen] = useState(false)
  const [last, setLast] = useState(climate.lastFrost)
  const [first, setFirst] = useState(climate.firstFrost)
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
  }, [open])

  const applyCustom = (l: string, f: string) => {
    if (!/^\d\d-\d\d$/.test(l) || !/^\d\d-\d\d$/.test(f)) return
    setClimate({ id: 'custom', name: 'Eigenes Klima', lastFrost: l, firstFrost: f })
  }
  const field = 'mt-1 w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm'

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex max-w-44 items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-sm hover:bg-secondary sm:max-w-60"
      >
        <span aria-hidden="true">❄</span>
        <span className="sr-only">Klima:</span>
        <span className="truncate">{climate.name}</span>
        <span aria-hidden="true" className="text-xs">▾</span>
      </button>
      {open && (
        <div id={panelId} role="dialog" aria-label="Klima wählen" className="fixed inset-x-3 top-16 z-50 rounded-xl border border-border bg-card p-3 shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Klima</p>
          <ul className="mt-1 space-y-1">
            {presets.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  aria-pressed={climate.id === p.id}
                  onClick={() => {
                    setClimate(p)
                    setOpen(false)
                  }}
                  className={'w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-secondary ' + (climate.id === p.id ? 'bg-secondary font-medium' : '')}
                >
                  {p.name}
                  {p.note && <span className="block text-xs font-normal text-muted-foreground">{p.note}</span>}
                </button>
              </li>
            ))}
          </ul>
          <fieldset className={'mt-2 rounded-lg border p-2 ' + (climate.id === 'custom' ? 'border-primary' : 'border-border')}>
            <legend className="px-1 text-sm font-medium">Eigene Frostdaten</legend>
            <label className="block text-xs">
              Letzter Frühjahrsfrost
              <input type="date" className={field} value={toInput(last)} onChange={(e) => e.target.value && (setLast(fromInput(e.target.value)), applyCustom(fromInput(e.target.value), first))} />
            </label>
            <label className="mt-2 block text-xs">
              Erster Herbstfrost
              <input type="date" className={field} value={toInput(first)} onChange={(e) => e.target.value && (setFirst(fromInput(e.target.value)), applyCustom(last, fromInput(e.target.value)))} />
            </label>
            <p className="mt-2 text-xs text-muted-foreground">Tipp: Frostdaten deines Ortes z. B. beim Wetterdienst nachsehen. Das Jahr wird ignoriert.</p>
          </fieldset>
        </div>
      )}
    </div>
  )
}
