import { Clock, Droplets, Gauge, MapPin, MoveHorizontal, Ruler, Shovel, Sprout, Sun } from 'lucide-react'
import { formatRange, type Seed } from '@/lib/seeds'

export function SeedFacts({ seed }: { seed: Seed }) {
  const facts = [
    { icon: Shovel, label: 'Sowing depth', value: seed.sowingDepth },
    { icon: MoveHorizontal, label: 'Plant spacing', value: seed.spacing },
    { icon: Sprout, label: 'Germination', value: `${formatRange(seed.daysToGerminate)} days` },
    { icon: Clock, label: 'Days to maturity', value: `${formatRange(seed.daysToMaturity)} days` },
    { icon: Sun, label: 'Light', value: seed.sun },
    { icon: Droplets, label: 'Water', value: seed.water },
    { icon: Ruler, label: 'Mature height', value: seed.height },
    { icon: MapPin, label: 'USDA zones', value: seed.zones },
    { icon: Gauge, label: 'Difficulty', value: seed.difficulty },
  ]

  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-3">
      {facts.map(({ icon: Icon, label, value }) => (
        <div key={label} className="flex flex-col gap-1 bg-card p-4">
          <dt className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <Icon className="size-4 text-primary" aria-hidden="true" />
            {label}
          </dt>
          <dd className="text-sm font-medium leading-snug">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
