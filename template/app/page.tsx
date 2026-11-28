import { Hero } from '@/components/hero'
import { SeedCatalog } from '@/components/seed-catalog'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { SEEDS } from '@/lib/seeds'

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero seedCount={SEEDS.length} />
        <SeedCatalog seeds={SEEDS} />
      </main>
      <SiteFooter />
    </>
  )
}
