import type { Advice } from '@/lib/advice'

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', viewBox: '0 0 24 24', 'aria-hidden': true } as const

export function AdviceIcon({ id, className = 'size-4' }: { id: Advice['id']; className?: string }) {
  switch (id) {
    case 'greenhouse':
      return <svg {...P} className={className}><path d="M3 20V11l9-7 9 7v9z" /><path d="M12 4v16M3 14h18" /></svg>
    case 'heat_glass':
      return <svg {...P} className={className}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
    case 'season_short':
      return <svg {...P} className={className}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4" /></svg>
    case 'winter_protection':
      return <svg {...P} className={className}><path d="M12 2v20M4.9 7l14.2 10M4.9 17L19.1 7M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5" /></svg>
    case 'pre_cultivate':
      return <svg {...P} className={className}><path d="M12 21v-9M12 12c0-4 3-6 7-6 0 4-3 6-7 6zM12 15c0-3-2-5-6-5 0 3 2 5 6 5z" /></svg>
    default:
      return <svg {...P} className={className}><circle cx="12" cy="12" r="9" /><path d="M12 8v.01M12 11v5" /></svg>
  }
}

export const LEVEL_CLS = {
  info: 'border-sky-400/50 bg-sky-50 text-sky-950 dark:bg-sky-950/30 dark:text-sky-100',
  warn: 'border-amber-400/60 bg-amber-50 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100',
  critical: 'border-red-500/50 bg-red-50 text-red-950 dark:bg-red-950/30 dark:text-red-100',
} as const
