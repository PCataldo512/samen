import type { Metadata } from 'next'
import { getArtGroups } from '@/lib/data'
import { CalendarView } from '@/components/calendar/calendar-view'

export const metadata: Metadata = {
  title: 'Kalender',
  description: 'Aussaat-, Auspflanz- und Erntekalender für dein Klima.',
}

export default function KalenderPage() {
  const groups = getArtGroups()
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <h1 className="font-serif text-3xl font-semibold tracking-tight">Kalender</h1>
      <CalendarView groups={groups} />
    </main>
  )
}
