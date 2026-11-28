import { Hero } from '@/components/hero'
import { SeedCatalog } from '@/components/seed-catalog'
import { getAllSummaries } from '@/lib/data'

export default function HomePage() {
  const seeds = getAllSummaries()
  return (
    <main>
      <Hero seedCount={seeds.length} />
      <SeedCatalog seeds={seeds} />
    </main>
  )
}
