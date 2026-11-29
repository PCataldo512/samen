import { SeedForm } from '@/components/seed-form/seed-form'

export const metadata = { title: 'Neue Sorte' }

export default function NeuPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="mb-1 text-2xl font-semibold">Neue Sorte anlegen</h1>
      <p className="mb-6 text-sm text-muted-foreground">Pflichtfelder: ID, Art, Anzeigename, wissenschaftlicher Name und Marke.</p>
      <SeedForm mode="new" />
    </main>
  )
}
