import type { SourceKind } from '@/lib/types'

const META: Record<SourceKind, { label: string; cls: string; title: string }> = {
  tuete: { label: 'Tüte', cls: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200', title: 'Von der Samentüte' },
  recherche: { label: 'Recherche', cls: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-200', title: 'Recherchiert' },
  schaetzung: { label: 'Schätzung', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200', title: 'Geschätzt, nicht belegt' },
}

export function SourceBadge({ kind, className = '' }: { kind?: SourceKind | null; className?: string }) {
  if (!kind || !META[kind]) return null
  const m = META[kind]
  return (
    <span
      title={m.title}
      className={`ml-1.5 inline-block rounded-full px-1.5 py-px align-middle text-[10px] font-medium leading-4 ${m.cls} ${className}`}
    >
      {m.label}
    </span>
  )
}
