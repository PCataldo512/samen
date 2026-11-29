'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LeafLogo } from '@/components/decor/leaf-logo'
import { ClimateSelect } from '@/components/climate/climate-select'

const NAV = [
  { href: '/', label: 'Übersicht' },
  { href: '/kalender', label: 'Kalender' },
  { href: '/neu', label: 'Neuer Samen' },
]

export function SiteHeader() {
  const pathname = (usePathname() || '/').replace(/\/$/, '') || '/'
  const isActive = (href: string) =>
    href === '/' ? pathname === '/' || pathname.startsWith('/pflanze') : pathname === href || pathname.startsWith(`${href}/`)

  return (
    <header className="sticky top-0 z-40 border-b-2 border-dashed border-border bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2 md:px-6">
        <Link href="/" className="group flex items-center gap-2 text-foreground">
          <LeafLogo className="size-9 transition-transform duration-300 group-hover:rotate-12" />
          <span className="font-serif text-xl font-semibold tracking-tight">Samen-Datenbank</span>
        </Link>
        <nav aria-label="Hauptnavigation" className="flex items-center gap-1 text-sm font-medium">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(n.href) ? 'page' : undefined}
              className={
                'rounded-full px-3 py-1.5 transition-all ' +
                (isActive(n.href)
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:-translate-y-px hover:bg-secondary hover:text-foreground')
              }
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center"><ClimateSelect /></div>
      </div>
    </header>
  )
}
