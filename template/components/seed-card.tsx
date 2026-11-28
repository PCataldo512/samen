import Image from 'next/image'
import Link from 'next/link'
import { Clock, Sun } from 'lucide-react'
import { formatRange, type Seed } from '@/lib/seeds'

export function SeedCard({ seed }: { seed: Seed }) {
  return (
    <Link
      href={`/seeds/${seed.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <div className="flex items-center justify-between border-b border-dashed border-input px-4 py-2 text-xs font-medium uppercase tracking-widest text-muted-foreground">
        <span>{seed.category}</span>
        {seed.heirloom && <span className="text-primary">Heirloom</span>}
      </div>
      <div className="relative aspect-square bg-card">
        <Image
          src={seed.image || '/placeholder.svg'}
          alt=""
          fill
          sizes="(min-width: 1024px) 280px, (min-width: 640px) 45vw, 90vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 bg-secondary/70 px-4 py-4">
        <div className="flex flex-col">
          <h3 className="font-serif text-xl font-semibold leading-snug">
            {seed.name}
            <span className="sr-only">, {seed.variety}</span>
          </h3>
          <p className="text-sm text-muted-foreground" aria-hidden="true">
            {seed.variety}
          </p>
          <p className="text-xs italic text-muted-foreground">{seed.botanicalName}</p>
        </div>
        <dl className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground/80">
          <div className="flex items-center gap-1">
            <dt>
              <Clock className="size-3.5 text-primary" aria-hidden="true" />
              <span className="sr-only">Days to maturity</span>
            </dt>
            <dd>{formatRange(seed.daysToMaturity)} days</dd>
          </div>
          <div className="flex items-center gap-1">
            <dt>
              <Sun className="size-3.5 text-primary" aria-hidden="true" />
              <span className="sr-only">Light</span>
            </dt>
            <dd>{seed.sun}</dd>
          </div>
        </dl>
      </div>
    </Link>
  )
}
