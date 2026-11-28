import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col items-center gap-4 px-4 py-24 text-center">
      <p className="font-serif text-6xl font-semibold text-primary">404</p>
      <h1 className="font-serif text-2xl font-semibold">Seite nicht gefunden</h1>
      <p className="text-muted-foreground">Diese Seite gibt es nicht – vielleicht wurde der Samen umgepflanzt.</p>
      <Link href="/" className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
        Zur Übersicht
      </Link>
    </main>
  )
}
