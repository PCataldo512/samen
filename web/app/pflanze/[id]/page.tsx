import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getAllSeeds, getArt, getSeed, summarize, summarizeArt } from '@/lib/data'
import { ANBAU_LABELS, type SeedRecord } from '@/lib/types'
import { withBase } from '@/lib/url'
import { AdviceList } from '@/components/advice/advice-list'
import { PacketCalendar } from '@/components/art-detail/packet-calendar'
import { ArtProfileSummary } from '@/components/art-detail/art-card'
import { SourceBadge } from '@/components/seed-detail/source-badge'
import { Section, Fact } from '@/components/seed-detail/section'
import { Thresholds } from '@/components/seed-detail/thresholds'

export const dynamicParams = false

export function generateStaticParams() {
  return getAllSeeds().map((s) => ({ id: s.id }))
}

type Props = { params: Promise<{ id: string }> }

function describe(s: SeedRecord) {
  const parts = [s.scientific_name, s.category, [s.seed.brand, s.seed.variety].filter(Boolean).join(' – ')].filter(Boolean)
  return parts.join(' · ')
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const s = getSeed(id)
  if (!s) return {}
  return { title: s.display_pid, description: describe(s) }
}

const ANBAU_GROUPS: { title: string; keys: string[] }[] = [
  { title: 'Temperatur', keys: ['temp_keimung', 'temp_pflanze', 'bodentemp'] },
  { title: 'Gießen & Boden', keys: ['giessen', 'bodenfeuchte', 'boden_art', 'boden_struktur', 'naehrstoffe'] },
  { title: 'Aussaat', keys: ['saat_feuchte', 'saat_umgebung', 'saat_nordelsass', 'standort_gewaechshaus', 'standort_freiland'] },
  { title: 'Pflege & Ernte', keys: ['pflege', 'stuetzen', 'ernte_zeit', 'ernte_reife', 'abraeumen'] },
  { title: 'Schädlinge & Krankheiten', keys: ['schaedlinge', 'krankheiten', 'vorbeugung', 'massnahmen'] },
]

const CARE_LABELS: [keyof SeedRecord['care'], string][] = [
  ['light', 'Licht'],
  ['watering', 'Gießen'],
  ['soil', 'Boden'],
  ['soil_ph', 'Boden-pH'],
  ['fertilization', 'Düngung'],
  ['pruning', 'Schnitt'],
]

function langName(code: string) {
  try {
    return new Intl.DisplayNames(['de'], { type: 'language' }).of(code) ?? code
  } catch {
    return code
  }
}

function isExpired(expiry: string | null) {
  return !!expiry && /^\d{4}-\d{2}/.test(expiry) && expiry.slice(0, 7) < new Date().toISOString().slice(0, 7)
}

function host(u: string) {
  try {
    return new URL(u).hostname.replace(/^www\./, '')
  } catch {
    return u
  }
}

export default async function PflanzePage({ params }: Props) {
  const { id } = await params
  const s = getSeed(id)
  if (!s) notFound()

  const all = getAllSeeds()
  const idx = all.findIndex((x) => x.id === id)
  const prev = idx > 0 ? all[idx - 1] : null
  const next = idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null

  const rec = getArt(s.art)
  const artSum = summarizeArt(s.art, rec, s)
  const packetSum = summarize(s)
  const siblings = all.filter((x) => x.art === s.art && x.id !== s.id)
  const src = (k: string) => s.sources?.[k] ?? null
  const [family, genus] = s.category.split(',').map((x) => x.trim())
  const photo = summarize(s).photo
  const expired = isExpired(s.seed.expiry)
  const sd = s.seed

  const facts: { label: string; value: string | null; key: string; node?: React.ReactNode }[] = [
    { label: 'Saattiefe', key: 'seed.depth_cm', value: sd.depth_cm != null ? `${sd.depth_cm} cm` : null },
    { label: 'Reihenabstand', key: 'seed.row_spacing_cm', value: sd.row_spacing_cm != null ? `${sd.row_spacing_cm} cm` : null },
    { label: 'Pflanzabstand', key: 'seed.plant_spacing_cm', value: sd.plant_spacing_cm != null ? `${sd.plant_spacing_cm} cm` : null },
    { label: 'Tage bis Ernte', key: 'seed.days_to_harvest', value: sd.days_to_harvest != null ? `${sd.days_to_harvest}` : null },
    { label: 'Frosthärte', key: 'seed.hardiness', value: sd.hardiness || null },
    { label: 'Menge', key: 'seed.quantity', value: sd.quantity || null },
    { label: 'Charge', key: 'seed.lot', value: sd.lot || null },
    { label: 'EAN', key: 'seed.ean', value: sd.ean || null },
    { label: 'Abgepackt', key: 'seed.packed', value: sd.packed || null },
    {
      label: 'Haltbar bis',
      key: 'seed.expiry',
      value: sd.expiry || null,
      node: sd.expiry ? (
        <>
          {sd.expiry}
          {expired && (
            <span className="ml-1.5 inline-block rounded-full bg-destructive px-2 py-px text-[10px] font-medium text-white">
              abgelaufen
            </span>
          )}
        </>
      ) : undefined,
    },
  ]

  const careRows = CARE_LABELS.filter(([k]) => s.care?.[k])
  const anbauGroups = ANBAU_GROUPS.map((g) => ({
    title: g.title,
    items: g.keys.filter((k) => s.anbau?.[k]),
  })).filter((g) => g.items.length)
  // keys not in any group
  const grouped = new Set(ANBAU_GROUPS.flatMap((g) => g.keys))
  const extra = Object.keys(s.anbau ?? {}).filter((k) => !grouped.has(k) && s.anbau[k])
  if (extra.length) anbauGroups.push({ title: 'Weiteres', items: extra })

  const byLang = new Map<string, string[]>()
  for (const c of s.common_names ?? []) byLang.set(c.lang, [...(byLang.get(c.lang) ?? []), c.name])

  const quellen = Object.entries(s.quellen ?? {})
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: s.display_pid,
    description: describe(s),
    url: `/pflanze/${s.id}`,
    ...(s.seed.brand ? { brand: { '@type': 'Brand', name: s.seed.brand } } : {}),
    ...(s.seed.ean ? { gtin: s.seed.ean } : {}),
    ...(photo ? { image: withBase(`/fotos/${photo}.jpg`) } : {}),
  }

  return (
    <main className="mx-auto w-full max-w-5xl space-y-4 px-4 py-6 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <nav className="text-sm">
        <Link href="/" className="text-muted-foreground hover:underline">
          ← Alle Pflanzen
        </Link>
      </nav>

      <header className="grid gap-4 rounded-2xl border bg-card p-4 sm:grid-cols-[14rem_1fr] sm:p-6">
        <div className="aspect-[4/3] overflow-hidden rounded-xl bg-muted sm:aspect-square">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={withBase(`/fotos/${photo}.jpg`)} alt={s.display_pid} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-muted-foreground">
              <span className="text-5xl" aria-hidden>🌱</span>
              <span className="text-xs">Kein Foto</span>
            </div>
          )}
        </div>
        <div className="min-w-0">
          <h1 className="font-serif text-3xl font-semibold">{s.display_pid}</h1>
          {s.alias && <p className="text-sm text-muted-foreground">Alias: {s.alias}</p>}
          <p className="mt-1 italic">
            {s.scientific_name}
            <SourceBadge kind={src('scientific_name')} />
          </p>
          <p className="text-sm text-muted-foreground">
            {family}
            {genus && <> · Gattung {genus}</>}
            <SourceBadge kind={src('category')} />
          </p>
          <p className="mt-2 text-sm">
            {[sd.brand, sd.variety].filter(Boolean).join(' · ')}
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <Link
              href={`/bearbeiten?id=${s.id}`}
              className="rounded-full bg-primary px-4 py-1.5 font-medium text-primary-foreground hover:bg-primary/90"
            >
              Bearbeiten
            </Link>
            <a
              href={withBase(`/daten/${s.id}.json`)}
              className="rounded-full border px-4 py-1.5 hover:bg-muted"
            >
              Rohdaten (JSON)
            </a>
          </div>
        </div>
      </header>

      <Link
        href={`/art/${s.art}`}
        className="flex items-center justify-between gap-3 rounded-2xl border bg-card p-4 hover:bg-muted sm:p-5"
      >
        <span>
          <span className="block text-xs uppercase tracking-wide text-muted-foreground">Art</span>
          <span className="font-serif text-lg font-semibold">{artSum.nameDe}</span>
          <span className="ml-2 text-sm italic text-muted-foreground">{artSum.taxon}</span>
        </span>
        <span className="text-sm text-primary">Artprofil →</span>
      </Link>

      {siblings.length > 0 && (
        <Section title="Weitere Sorten dieser Art">
          <ul className="flex flex-wrap gap-2 text-sm">
            {siblings.map((x) => (
              <li key={x.id}>
                <Link href={`/pflanze/${x.id}`} className="inline-block rounded-full border px-3 py-1 hover:bg-muted">
                  {x.seed.variety || x.display_pid}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Aussaat- & Erntekalender">
        <div className="mb-3"><AdviceList art={artSum} compact /></div>
        <PacketCalendar packet={packetSum} art={artSum} origin={s.origin} />
      </Section>

      {rec && (
        <Section title="Artprofil im Überblick">
          <ArtProfileSummary art={rec} />
        </Section>
      )}

      <Section title="Eckdaten">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
          {facts
            .filter((f) => f.value)
            .map((f) => (
              <Fact key={f.key} label={f.label}>
                {f.node ?? f.value}
                <SourceBadge kind={src(f.key)} />
              </Fact>
            ))}
        </dl>
      </Section>

      <Section title="Schwellenwerte">
        <Thresholds t={s.thresholds} sources={s.sources ?? {}} />
      </Section>

      {careRows.length > 0 && (
        <Section title="Pflege">
          <dl className="space-y-3">
            {careRows.map(([k, label]) => (
              <Fact key={k} label={label}>
                {s.care[k]}
                <SourceBadge kind={src(`care.${k}`)} />
              </Fact>
            ))}
          </dl>
        </Section>
      )}

      {anbauGroups.length > 0 && (
        <Section title="Anbau">
          <div className="space-y-5">
            {anbauGroups.map((g) => (
              <div key={g.title}>
                <h3 className="mb-2 text-sm font-semibold text-primary">{g.title}</h3>
                <dl className="space-y-3">
                  {g.items.map((k) => (
                    <Fact key={k} label={ANBAU_LABELS[k] ?? k}>
                      {s.anbau[k]}
                      <SourceBadge kind={src(`anbau.${k}`)} />
                    </Fact>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </Section>
      )}

      {byLang.size > 0 && (
        <Section title="Namen in anderen Sprachen">
          <dl className="grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            {[...byLang].map(([lang, names]) => (
              <div key={lang} className="flex gap-2">
                <dt className="w-28 shrink-0 text-muted-foreground">{langName(lang)}</dt>
                <dd>{names.join(', ')}</dd>
              </div>
            ))}
          </dl>
          <SourceBadge kind={src('common_names')} className="!ml-0 mt-2" />
        </Section>
      )}

      {s.origin && (
        <Section title="Herkunft">
          <p className="text-sm">
            {s.origin}
            <SourceBadge kind={src('origin')} />
          </p>
        </Section>
      )}

      {s.notes && (
        <Section title="Notizen">
          <p className="whitespace-pre-line text-sm">{s.notes}</p>
        </Section>
      )}

      {(s.urls?.length > 0 || quellen.length > 0) && (
        <Section title="Quellen">
          {s.urls?.length > 0 && (
            <ul className="mb-3 list-disc space-y-1 pl-5 text-sm">
              {s.urls.map((u) => (
                <li key={u} className="break-all">
                  <a href={u} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
                    {host(u)}
                  </a>
                </li>
              ))}
            </ul>
          )}
          {quellen.length > 0 && (
            <dl className="space-y-1.5 text-xs">
              {quellen.map(([field, v]) => (
                <div key={field} className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
                  <dt className="shrink-0 font-mono text-muted-foreground sm:w-56">{field}</dt>
                  <dd className="break-all">
                    {(Array.isArray(v) ? v : [v]).map((u, i) =>
                      /^https?:\/\//.test(u) ? (
                        <a key={i} href={u} target="_blank" rel="noopener noreferrer" className="mr-2 text-primary underline underline-offset-2">
                          {host(u)}
                        </a>
                      ) : (
                        <span key={i} className="mr-2">{u}</span>
                      ),
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </Section>
      )}

      <nav className="flex justify-between gap-4 pt-2 text-sm">
        {prev ? <Link href={`/pflanze/${prev.id}`} className="hover:underline">← {prev.display_pid}</Link> : <span />}
        {next ? <Link href={`/pflanze/${next.id}`} className="text-right hover:underline">{next.display_pid} →</Link> : <span />}
      </nav>
    </main>
  )
}
