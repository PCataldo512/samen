import Link from 'next/link'
import { Sprout } from 'lucide-react'

export function SiteHeader() {
  return (
    <header className="border-b border-border/70 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70 sticky top-0 z-40">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2 text-foreground">
          <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Sprout className="size-5" aria-hidden="true" />
          </span>
          <span className="font-serif text-xl font-semibold tracking-tight">Seedkeep</span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-6 text-sm font-medium text-muted-foreground">
          <Link href="/#catalog" className="transition-colors hover:text-foreground">
            Browse seeds
          </Link>
          <Link href="/#about" className="hidden transition-colors hover:text-foreground sm:inline">
            About
          </Link>
        </nav>
      </div>
    </header>
  )
}
