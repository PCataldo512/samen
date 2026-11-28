import Link from 'next/link'
import type { SeedSummary } from '@/lib/types'
import { MONTHS_DE } from '@/lib/types'
import { KINDS } from './shared'

export function YearMatrix({ seeds }: { seeds: SeedSummary[] }) {
  const groups = new Map<string, SeedSummary[]>()
  for (const s of seeds) {
    const f = s.family || 'Ohne Familie'
    groups.set(f, [...(groups.get(f) ?? []), s])
  }
  const families = [...groups.keys()].sort((a, b) => a.localeCompare(b, 'de'))

  return (
    <div className="mt-4">
      <ul className="mb-3 flex flex-wrap gap-4 text-sm">
        {KINDS.map((k) => (
          <li key={k.key} className="flex items-center gap-2">
            <span className={`size-3.5 rounded-sm ${k.cls}`} aria-hidden="true" />
            {k.label}
          </li>
        ))}
      </ul>
      <div className="max-h-[75vh] overflow-auto rounded-xl border border-border bg-card">
        <table className="w-full border-separate border-spacing-0 text-xs">
          <thead>
            <tr>
              <th className="sticky left-0 top-0 z-20 min-w-44 border-b border-border bg-card px-3 py-2 text-left font-medium">
                Samen
              </th>
              {MONTHS_DE.map((m) => (
                <th key={m} className="sticky top-0 z-10 min-w-9 border-b border-border bg-card px-1 py-2 text-center font-medium">
                  {m}
                </th>
              ))}
            </tr>
          </thead>
          {families.map((f) => (
            <tbody key={f}>
              <tr>
                <th
                  colSpan={13}
                  scope="colgroup"
                  className="sticky left-0 bg-secondary px-3 py-1 text-left font-serif text-sm font-semibold"
                >
                  {f}
                </th>
              </tr>
              {groups.get(f)!.map((s) => (
                <tr key={s.id}>
                  <th scope="row" className="sticky left-0 z-10 border-b border-border/60 bg-card px-3 py-1 text-left font-normal">
                    <Link href={`/pflanze/${s.id}`} className="underline-offset-4 hover:underline">
                      {s.name}
                    </Link>
                  </th>
                  {MONTHS_DE.map((m, i) => {
                    const hit = KINDS.filter((k) => s[k.key].includes(i + 1))
                    return (
                      <td
                        key={m}
                        className="border-b border-border/60 p-0.5"
                        title={hit.length ? `${m}: ${hit.map((h) => h.label).join(', ')}` : undefined}
                      >
                        <div className="flex h-5 flex-col gap-px">
                          {hit.length ? (
                            hit.map((h) => <span key={h.key} className={`block flex-1 rounded-sm ${h.cls}`} />)
                          ) : (
                            <span className="block flex-1 rounded-sm bg-muted/50" />
                          )}
                        </div>
                        <span className="sr-only">{hit.map((h) => h.label).join(', ')}</span>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  )
}
