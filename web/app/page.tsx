import { Hero } from '@/components/hero'
import { SeedCatalog } from '@/components/seed-catalog'
import { ThisMonth } from '@/components/climate/this-month'
import { getArtGroups } from '@/lib/data'

export default function HomePage() {
  const groups = getArtGroups()
  const seedCount = groups.reduce((n, g) => n + g.packetCount, 0)
  return (
    <main>
      <Hero seedCount={seedCount} artCount={groups.length}>
        <ThisMonth groups={groups} />
      </Hero>
      <SeedCatalog groups={groups} />
    </main>
  )
}
