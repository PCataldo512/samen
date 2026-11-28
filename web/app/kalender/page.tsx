import type { Metadata } from 'next'
import { getAllSummaries } from '@/lib/data'
import { NowView } from '@/components/calendar/now-view'
import { YearMatrix } from '@/components/calendar/year-matrix'

export const metadata: Metadata = {
  title: 'Kalender',
  description: 'Aussaat- und Erntekalender: Was ist in diesem Monat zu tun?',
}

export default function KalenderPage() {
  const seeds = getAllSummaries()
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <h1 className="font-serif text-3xl font-semibold tracking-tight">Kalender</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Standort des Autors: Nordelsass, Zone 7b (Eisheilige Mitte Mai) – die Monate sind darauf abgestimmt.
      </p>
      <section className="mt-8" aria-labelledby="jetzt">
        <h2 id="jetzt" className="font-serif text-2xl font-semibold">Was jetzt tun?</h2>
        <NowView seeds={seeds} />
      </section>
      <section className="mt-14" aria-labelledby="jahr">
        <h2 id="jahr" className="font-serif text-2xl font-semibold">Das ganze Jahr</h2>
        <YearMatrix seeds={seeds} />
      </section>
    </main>
  )
}
