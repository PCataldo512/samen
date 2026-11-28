import { MONTHS_DE } from '@/lib/types'

type Props = {
  sowIndoor: number[]
  sowOutdoor: number[]
  harvest: number[]
  className?: string
}

const ROWS = [
  { key: 'sowIndoor', label: 'Aussaat drinnen', color: 'bg-[#8fa883]' },
  { key: 'sowOutdoor', label: 'Aussaat draußen', color: 'bg-primary' },
  { key: 'harvest', label: 'Ernte', color: 'bg-accent' },
] as const

export function SowingCalendar({ sowIndoor, sowOutdoor, harvest, className }: Props) {
  const data = { sowIndoor, sowOutdoor, harvest }
  const current = new Date().getMonth() + 1
  return (
    <div className={className}>
      <div className="overflow-x-auto">
        <div className="grid min-w-[480px] grid-cols-[7rem_repeat(12,minmax(0,1fr))] items-center gap-1 text-xs">
          <div />
          {MONTHS_DE.map((m, i) => (
            <div
              key={m}
              className={`text-center ${i + 1 === current ? 'font-bold text-foreground' : 'text-muted-foreground'}`}
            >
              {m}
            </div>
          ))}
          {ROWS.map((row) => (
            <div key={row.key} className="contents">
              <div className="pr-2 text-sm">{row.label}</div>
              {MONTHS_DE.map((m, i) => {
                const on = (data[row.key] ?? []).includes(i + 1)
                return (
                  <div
                    key={m}
                    title={on ? `${row.label}: ${m}` : undefined}
                    className={`h-6 rounded-md ${on ? row.color : 'bg-muted'} ${i + 1 === current ? 'ring-1 ring-foreground/30' : ''}`}
                  >
                    <span className="sr-only">{on ? `${row.label} im ${m}` : ''}</span>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
