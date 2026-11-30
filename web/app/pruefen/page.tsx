import type { Metadata } from 'next'
import Link from 'next/link'
import { getArtGroups } from '@/lib/data'
import { REVIEW_STATE_LABELS, fmtDate, reviewState, type ReviewState } from '@/lib/review'

export const metadata: Metadata = {
  title: 'Prüfliste',
  description: 'Alle Arten mit ihrem Prüfstand: Platzhalter, Entwurf, KI-geprüft, von Hand geprüft',
}

const ORDER: ReviewState[] = ['platzhalter', 'entwurf', 'ki', 'mensch']
const HELP: Record<ReviewState, string> = {
  platzhalter: 'Noch kein Profil, nur Tüten vorhanden.',
  entwurf: 'Profil ohne belegte Quellen.',
  ki: 'Recherchiert, Zitate per Skript und zweitem KI-Durchgang geprüft, noch nicht von Hand.',
  mensch: 'Von dir geprüft.',
}

export default function PruefenPage() {
  const rows = getArtGroups().map((g) => {
    const a = g.art
    const state: ReviewState = a.hasProfile ? reviewState(a.reviewStatus, a.reviewBy) : 'platzhalter'
    return { slug: a.art, name: a.nameDe, taxon: a.taxon, state, on: a.reviewCheckedOn ?? null, packets: g.packetCount }
  })
  const by = new Map<ReviewState, typeof rows>(ORDER.map((s) => [s, rows.filter((r) => r.state === s)]))

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <nav className="text-sm"><Link href="/" className="text-muted-foreground hover:underline">← Alle Pflanzen</Link></nav>
      <header>
        <h1 className="font-serif text-3xl font-semibold">Prüfliste</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {rows.length} Arten. {by.get('mensch')!.length} von Hand geprüft, {by.get('ki')!.length} KI-geprüft,{' '}
          {by.get('entwurf')!.length} Entwurf, {by.get('platzhalter')!.length} Platzhalter. Auf der Artseite kannst du unter „Selbst prüfen“ eine Art als geprüft markieren.
        </p>
      </header>
      {ORDER.map((s) => {
        const list = by.get(s)!
        return (
          <section key={s} aria-labelledby={`h-${s}`}>
            <h2 id={`h-${s}`} className="font-serif text-xl font-semibold">
              {REVIEW_STATE_LABELS[s]} <span className="text-base font-normal text-muted-foreground">({list.length})</span>
            </h2>
            <p className="text-xs text-muted-foreground">{HELP[s]}</p>
            {list.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">Keine.</p>
            ) : (
              <ul className="mt-2 divide-y rounded-xl border bg-card">
                {list.map((r) => (
                  <li key={r.slug}>
                    <Link href={`/art/${r.slug}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-3 py-2 hover:bg-muted">
                      <span className="font-medium">{r.name}</span>
                      <span className="text-sm italic text-muted-foreground">{r.taxon}</span>
                      <span className="ml-auto text-xs text-muted-foreground">
                        {r.on && (s === 'mensch' || s === 'ki') ? `${fmtDate(r.on)} · ` : ''}{r.packets} {r.packets === 1 ? 'Tüte' : 'Tüten'}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </main>
  )
}
