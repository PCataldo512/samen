import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getAllArtSlugs, getArt, getArtGroups, getAllSeeds } from '@/lib/data'
import { FROST_LABELS, LIFECYCLE_LABELS } from '@/lib/types'
import { familyColor } from '@/lib/family-colors'
import { Section } from '@/components/seed-detail/section'
import { SourceBadge } from '@/components/seed-detail/source-badge'
import { ClimateCalendar } from '@/components/art-detail/climate-calendar'
import { AdviceList } from '@/components/advice/advice-list'
import { ClimateNeedsBlock, Pending, ProfileSections, Quellen, ReviewNotice } from '@/components/art-detail/profile'

export const dynamicParams = false

export function generateStaticParams() {
  return getAllArtSlugs().map((slug) => ({ slug }))
}

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const art = getArt(slug)
  const seed = getAllSeeds().find((s) => s.art === slug)
  if (!art && !seed) return {}
  return {
    title: art?.name_de ?? seed!.display_pid,
    description: art ? `${art.name_de} (${art.taxon}) – Boden, Platz, Aussaat, Nachbarn, Kompost` : seed!.scientific_name,
  }
}

const SECTION_TITLES = ['Boden', 'Größe & Platz', 'Standort', 'Pikieren', 'Nachbarn', 'Abräumen & Kompost']

export default async function ArtPage({ params }: Props) {
  const { slug } = await params
  const group = getArtGroups().find((g) => g.art.art === slug)
  if (!group) notFound()
  const rec = getArt(slug)
  const known = new Set(getAllArtSlugs())
  const art = group.art
  const first = group.varieties[0]?.packets[0] ?? null
  const color = familyColor(art.family)

  return (
    <main className="mx-auto w-full max-w-5xl space-y-4 px-4 py-6 sm:px-6">
      <nav className="text-sm">
        <Link href="/" className="text-muted-foreground hover:underline">← Alle Pflanzen</Link>
      </nav>

      <header className="rounded-2xl border bg-card p-4 sm:p-6" style={{ borderLeft: `6px solid ${color}` }}>
        <h1 className="font-serif text-3xl font-semibold">{art.nameDe}</h1>
        <p className="mt-1 italic">{art.taxon}</p>
        {rec && rec.synonyms.length > 0 && <p className="text-sm text-muted-foreground">Synonyme: {rec.synonyms.join(', ')}</p>}
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <span className="rounded-full px-2.5 py-1 font-medium text-white" style={{ background: color }}>{art.family}</span>
          {rec && <span className="rounded-full border px-2.5 py-1">{LIFECYCLE_LABELS[rec.lifecycle]}</span>}
          {rec && <span className="rounded-full border px-2.5 py-1">{FROST_LABELS[rec.frost]}</span>}
          {rec && <SourceBadge kind={rec.sources?.frost} className="!ml-0 self-center" />}
          {!rec && <span className="rounded-full border px-2.5 py-1 text-muted-foreground">Profil folgt</span>}
        </div>
      </header>

      <AdviceList art={art} />

      {rec && <ReviewNotice art={rec} />}

      <Section title="Sorten & Tüten">
        <ul className="space-y-3">
          {group.varieties.map((v) => (
            <li key={v.key}>
              <div className="font-medium">
                {v.variety}
                {v.packets.length > 1 && <span className="ml-2 text-sm font-normal text-muted-foreground">— {v.packets.length} Tüten</span>}
              </div>
              <ul className="mt-1 space-y-0.5 pl-4 text-sm">
                {v.packets.map((p) => (
                  <li key={p.id}>
                    <Link href={`/pflanze/${p.id}`} className="text-primary underline underline-offset-2">{p.brand || p.name}</Link>
                    <span className="text-muted-foreground"> · haltbar bis {p.expiry ?? 'unbekannt'}</span>
                    {p.expired && <span className="ml-1.5 rounded-full bg-destructive px-2 py-px text-[10px] font-medium text-white">abgelaufen</span>}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Klima-Kalender">
        <ClimateCalendar packet={first} art={art} />
        {rec ? <><SourceBadge kind={rec.sources?.timing} className="!ml-0 mt-2" /><Quellen art={rec} keys={['timing']} /></> : <Pending />}
      </Section>

      {rec && <ClimateNeedsBlock art={rec} />}

      {rec ? (
        <ProfileSections art={rec} known={known} />
      ) : (
        SECTION_TITLES.map((t) => (
          <Section key={t} title={t}><Pending /></Section>
        ))
      )}
    </main>
  )
}
