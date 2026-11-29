import { MONTHS_DE } from '@/lib/types'
import type { Climate } from '@/lib/climate'
import { fmtMmdd, frostPositions } from './art-months'

/** 12-month strip with frost-free band and frost markers. `month` (1-12) highlights a month. */
export function FrostTimeline({ climate, month, onPick }: { climate: Climate; month?: number; onPick?: (m: number) => void }) {
  const { last, first } = frostPositions(climate)
  const pct = (x: number) => `${(x / 12) * 100}%`
  return (
    <div className="select-none">
      <div className="relative h-9 overflow-hidden rounded-lg border border-border bg-[color-mix(in_srgb,#6aa3d9_14%,var(--card,#fff))]">
        <div
          className="absolute inset-y-0 bg-[color-mix(in_srgb,var(--cal-outdoor,#4a6b3e)_22%,transparent)]"
          style={{ left: pct(last), width: `${((first - last) / 12) * 100}%` }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 grid grid-cols-12">
          {MONTHS_DE.map((m, i) => {
            const active = month === i + 1
            const cls =
              'flex items-end justify-center border-l border-border/50 pb-0.5 text-[10px] first:border-l-0 sm:text-xs ' +
              (active ? 'bg-primary/20 font-semibold ring-2 ring-inset ring-primary' : '')
            return onPick ? (
              <button key={m} type="button" onClick={() => onPick(i + 1)} aria-label={m} aria-pressed={active} className={cls + ' cursor-pointer hover:bg-primary/10'}>
                {m}
              </button>
            ) : (
              <span key={m} className={cls}>{m}</span>
            )
          })}
        </div>
        {[
          { p: last, t: 'Letzter Frost' },
          { p: first, t: 'Erster Frost' },
        ].map((f) => (
          <span key={f.t} className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#3b7dc4]" style={{ left: pct(f.p) }} title={f.t}>
            <span className="absolute -top-px left-1/2 -translate-x-1/2 text-[11px] leading-none" aria-hidden="true">❄</span>
          </span>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">Frostfreie Zeit:</span> {fmtMmdd(climate.lastFrost)} bis {fmtMmdd(climate.firstFrost)}
        <span className="text-[#3b7dc4]"> ❄ = Frostdaten</span>
      </p>
    </div>
  )
}
