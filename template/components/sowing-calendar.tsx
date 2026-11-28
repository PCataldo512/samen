import { MONTH_LABELS, MONTH_NAMES, type Seed } from '@/lib/seeds'
import { cn } from '@/lib/utils'

const ROWS = [
  { key: 'sowIndoors', label: 'Sow indoors', className: 'bg-chart-3' },
  { key: 'sowOutdoors', label: 'Sow outdoors', className: 'bg-primary' },
  { key: 'harvest', label: 'Harvest', className: 'bg-accent' },
] as const

export function SowingCalendar({ seed }: { seed: Seed }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] table-fixed border-separate border-spacing-1 text-sm">
        <caption className="sr-only">Planting calendar for {seed.name} (Northern Hemisphere, temperate)</caption>
        <thead>
          <tr>
            <th scope="col" className="w-28 text-left font-normal">
              <span className="sr-only">Activity</span>
            </th>
            {MONTH_LABELS.map((m, i) => (
              <th key={i} scope="col" className="text-center text-xs font-medium text-muted-foreground">
                <abbr title={MONTH_NAMES[i]} className="no-underline">
                  {m}
                </abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => {
            const months = seed[row.key]
            return (
              <tr key={row.key}>
                <th scope="row" className="pr-2 text-left text-xs font-medium whitespace-nowrap">
                  {row.label}
                </th>
                {MONTH_NAMES.map((name, i) => {
                  const active = months.includes(i + 1)
                  return (
                    <td key={name} className="p-0">
                      <div
                        className={cn('h-7 rounded-md', active ? row.className : 'bg-muted')}
                        title={active ? `${row.label}: ${name}` : undefined}
                      >
                        <span className="sr-only">{active ? `${name}: yes` : `${name}: no`}</span>
                      </div>
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-muted-foreground">
        Timings are for temperate Northern Hemisphere gardens. Adjust for your local frost dates.
      </p>
    </div>
  )
}
