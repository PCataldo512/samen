'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Sprout } from 'lucide-react'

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
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2 md:px-6">
        <Link href="/" className="flex items-center gap-2 text-foreground">
          <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Sprout className="size-5" aria-hidden="true" />
          </span>
          <span className="font-serif text-xl font-semibold tracking-tight">Samen-Datenbank</span>
        </Link>
        <nav aria-label="Hauptnavigation" className="flex items-center gap-1 text-sm font-medium">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(n.href) ? 'page' : undefined}
              className={
                'rounded-full px-3 py-1.5 transition-colors ' +
                (isActive(n.href)
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground')
              }
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}
