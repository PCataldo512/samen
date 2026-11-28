import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Check } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { SeedCard } from '@/components/seed-card'
import { SeedFacts } from '@/components/seed-facts'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { SowingCalendar } from '@/components/sowing-calendar'
import { SEEDS, getSeedBySlug } from '@/lib/seeds'

export function generateStaticParams() {
  return SEEDS.map((seed) => ({ slug: seed.slug }))
}

export async function generateMetadata({ params }: PageProps<'/seeds/[slug]'>): Promise<Metadata> {
  const { slug } = await params
  const seed = getSeedBySlug(slug)
  if (!seed) return {}
  return {
    title: `${seed.name} ‘${seed.variety}’`,
    description: seed.description,
  }
}

export default async function SeedPage({ params }: PageProps<'/seeds/[slug]'>) {
  const { slug } = await params
  const seed = getSeedBySlug(slug)
  if (!seed) notFound()

  const related = SEEDS.filter(
    (s) => s.slug !== seed.slug && (s.family === seed.family || s.category === seed.category),
  ).slice(0, 3)

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 pt-8 md:px-6">
        <Link
          href="/#catalog"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to all seeds
        </Link>

        <article className="mt-6 flex flex-col gap-12">
          <div className="grid gap-8 md:grid-cols-5 md:gap-12">
            <div className="relative aspect-square overflow-hidden rounded-3xl border border-border bg-card md:col-span-2">
              <Image
                src={seed.image || '/placeholder.svg'}
                alt={`Botanical illustration of ${seed.name} ‘${seed.variety}’`}
                fill
                priority
                sizes="(min-width: 768px) 40vw, 100vw"
                className="object-cover"
              />
            </div>

            <div className="flex flex-col gap-5 md:col-span-3">
              <div className="flex flex-wrap gap-2">
                <Badge className="rounded-full">{seed.category}</Badge>
                <Badge variant="secondary" className="rounded-full">
                  {seed.lifecycle}
                </Badge>
                {seed.heirloom && (
                  <Badge variant="outline" className="rounded-full border-primary/40 text-primary">
                    Heirloom
                  </Badge>
                )}
              </div>
              <div className="flex flex-col gap-1">
                <h1 className="font-serif text-4xl font-medium tracking-tight text-balance md:text-5xl">
                  {seed.name} <span className="text-primary">‘{seed.variety}’</span>
                </h1>
                <p className="text-muted-foreground">
                  <span className="italic">{seed.botanicalName}</span> · {seed.family}
                </p>
              </div>
              <p className="text-lg leading-relaxed text-pretty">{seed.description}</p>
              <SeedFacts seed={seed} />
            </div>
          </div>

          <section aria-labelledby="calendar-heading" className="rounded-3xl border border-border bg-card p-6 md:p-8">
            <h2 id="calendar-heading" className="font-serif text-2xl font-medium">
              Planting calendar
            </h2>
            <div className="mt-5">
              <SowingCalendar seed={seed} />
            </div>
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            <section aria-labelledby="tips-heading" className="rounded-3xl border border-border bg-card p-6 md:p-8">
              <h2 id="tips-heading" className="font-serif text-2xl font-medium">
                Growing tips
              </h2>
              <ul className="mt-5 flex flex-col gap-4">
                {seed.tips.map((tip) => (
                  <li key={tip} className="flex gap-3 leading-relaxed">
                    <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section
              aria-labelledby="companions-heading"
              className="rounded-3xl border border-border bg-secondary/70 p-6 md:p-8"
            >
              <h2 id="companions-heading" className="font-serif text-2xl font-medium">
                Good companions
              </h2>
              <p className="mt-2 leading-relaxed text-muted-foreground">
                Plants that grow happily alongside {seed.name.toLowerCase()}.
              </p>
              <ul className="mt-5 flex flex-wrap gap-2">
                {seed.companions.map((c) => (
                  <li key={c} className="rounded-full border border-input bg-card px-4 py-1.5 text-sm">
                    {c}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {related.length > 0 && (
            <section aria-labelledby="related-heading" className="flex flex-col gap-5">
              <h2 id="related-heading" className="font-serif text-2xl font-medium">
                You might also like
              </h2>
              <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((s) => (
                  <li key={s.slug}>
                    <SeedCard seed={s} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
      </main>
      <SiteFooter />
    </>
  )
}
