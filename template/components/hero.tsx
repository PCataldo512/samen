import Image from 'next/image'

export function Hero({ seedCount }: { seedCount: number }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-10 md:px-6 md:pt-16">
      <div className="flex flex-col gap-4 md:max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">A garden seed library</p>
        <h1 className="font-serif text-4xl font-medium leading-tight tracking-tight text-balance md:text-6xl">
          Find the right seed for every corner of your garden.
        </h1>
        <p className="text-lg leading-relaxed text-muted-foreground text-pretty">
          Browse {seedCount} seed varieties and look up everything you need to grow them — when to sow, how deep,
          how far apart, and when to expect a harvest.
        </p>
      </div>
      <div className="relative mt-10 aspect-[16/9] overflow-hidden rounded-3xl border border-border bg-secondary md:aspect-[23/10]">
        <Image
          src="/images/hero-garden.webp"
          alt="Watercolor illustration of a potting bench with seedlings in clay pots, a trowel, scattered seeds, and seed packets"
          fill
          priority
          sizes="(min-width: 1152px) 1152px, 100vw"
          className="object-cover object-center"
        />
      </div>
    </section>
  )
}
