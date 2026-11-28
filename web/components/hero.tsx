import { Sprout } from 'lucide-react'

export function Hero({ seedCount }: { seedCount: number }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-8 pb-2 md:px-6 md:pt-12">
      <div className="flex flex-col gap-3">
        <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-primary">
          <Sprout className="size-4" aria-hidden /> {seedCount} Samentüten
        </p>
        <h1 className="font-serif text-4xl font-medium leading-tight tracking-tight text-balance md:text-5xl">
          Samen-Datenbank
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground text-pretty md:text-lg">
          Aussaat, Ernte und Anbauhinweise für {seedCount} Sorten aus dem eigenen Samenvorrat – durchsuchbar und filterbar.
        </p>
      </div>
    </section>
  )
}
