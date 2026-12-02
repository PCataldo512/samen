import Link from 'next/link'
import { Fact, Section } from '@/components/seed-detail/section'
import { SourceBadge } from '@/components/seed-detail/source-badge'
import { areaLabel, areaSideCm } from '@/lib/climate'
import {
  CLEARING_LABELS, COMPOST_DISEASED_LABELS, COMPOST_LABELS, RATING_LABELS, SOIL_LABELS,
  type ArtRecord, type Companion, type GreenhouseMode, type Rating, type SoilType,
} from '@/lib/types'

export const Pending = () => <p className="text-sm italic text-muted-foreground">Profil folgt</p>

function host(u: string) {
  try { return new URL(u).hostname.replace(/^www\./, '') } catch { return u }
}

export function Quellen({ art, keys }: { art: ArtRecord; keys: string[] }) {
  const urls = [...new Set(keys.flatMap((k) => { const v = art.quellen?.[k]; return v ? (Array.isArray(v) ? v : [v]) : [] }))]
  if (!urls.length) return null
  return (
    <p className="mt-3 text-xs text-muted-foreground">
      Quellen:{' '}
      {urls.map((u) => /^https?:\/\//.test(u)
        ? <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="mr-2 text-primary underline underline-offset-2">{host(u)}</a>
        : <span key={u} className="mr-2">{u}</span>)}
    </p>
  )
}

/** Disclosure listing the quotes + links behind a section (belege[field]). */
export function Belege({ art, keys }: { art: ArtRecord; keys: string[] }) {
  const items = keys.flatMap((k) => (art.belege?.[k] ?? []).map((b) => ({ k, ...b })))
  if (!items.length) return null
  return (
    <details className="mt-3 text-xs">
      <summary className="cursor-pointer text-muted-foreground">Belege ({items.length})</summary>
      <ul className="mt-2 space-y-2">
        {items.map((b, i) => (
          <li key={i} className="border-l-2 border-border pl-3">
            <q className="text-foreground">{b.quote}</q>
            <a href={b.url} target="_blank" rel="noopener noreferrer" className="ml-1.5 text-primary underline underline-offset-2">{host(b.url)}</a>
          </li>
        ))}
      </ul>
    </details>
  )
}

const HEAT = { low: 'gering', medium: 'mittel', high: 'hoch' } as const

export function ClimateNeedsBlock({ art }: { art: ArtRecord }) {
  const n = art.climate_needs
  if (!n) return null
  const rows: [string, string][] = [['Wärmebedarf', HEAT[n.heat]]]
  if (n.min_july_mean_c != null) rows.push(['Min. Juli-Mittel', `${fmt(n.min_july_mean_c)} °C`])
  if (n.min_frost_free_days != null) rows.push(['Frostfreie Tage', `ca. ${n.min_frost_free_days}`])
  if (n.winter_min_c != null) rows.push(['Winterhärte bis', `${fmt(n.winter_min_c)} °C`])
  return (
    <Section title="Klimaansprüche">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {rows.map(([k, v]) => <Fact key={k} label={k}>{v}</Fact>)}
      </dl>
      <Belege art={art} keys={['climate_needs', 'harvest_windows', 'days_to_harvest']} />
    </Section>
  )
}

const GERM_LIGHT = { light: 'Lichtkeimer – nicht oder nur hauchdünn bedecken', dark: 'Dunkelkeimer – gut mit Erde bedecken', neutral: 'normal bedecken' } as const
const LIGHT = { full_sun: 'volle Sonne (6+ h)', sun_partial: 'Sonne bis Halbschatten', partial_shade: 'Halbschatten (3–6 h)' } as const
export const GH_MODE: Record<GreenhouseMode, string> = {
  summer_heat: 'Sommer (Wärme)', early_spring: 'früher Start im Frühjahr', autumn_winter: 'Herbst-/Winterkultur',
  overwinter: 'Überwinterung', not_useful: 'kaum Vorteil',
}
const tr = (r: [number, number], u = '°C') => (r[0] === r[1] ? `${fmt(r[0])} ${u}` : `${fmt(r[0])}–${fmt(r[1])} ${u}`)

/** Keimung, Licht & Temperatur (schema v2.1); falls back to timing.min_soil_temp_c. */
export function GrowthBlock({ art }: { art: ArtRecord }) {
  const g = art.germination
  const t = art.temperature
  const sowSoil = art.timing?.min_soil_temp_c ?? null
  const germ: [string, React.ReactNode][] = []
  if (g?.min_c != null) germ.push(['Keimt ab', `${fmt(g.min_c)} °C`])
  if (sowSoil != null && sowSoil !== g?.min_c) germ.push(['Aussaat ab', `${fmt(sowSoil)} °C`])
  if (g?.opt_c) germ.push(['Optimal', tr(g.opt_c)])
  if (g?.max_c != null) germ.push(['Keimt kaum über', `${fmt(g.max_c)} °C`])
  if (g?.days) germ.push(['Keimdauer', tr(g.days, 'Tage')])
  const grow: [string, React.ReactNode][] = []
  if (art.light) grow.push(['Licht', LIGHT[art.light]])
  if (t?.growth_opt_c) grow.push(['Wachstum optimal', tr(t.growth_opt_c)])
  if (t?.heat_stress_c != null) grow.push(['Hitzestress ab', `${fmt(t.heat_stress_c)} °C`])
  if (!germ.length && !grow.length) return null
  return (
    <Section title="Keimung, Licht & Temperatur">
      {germ.length > 0 && (
        <>
          <h3 className="mb-2 text-sm font-semibold">Keimung <span className="font-normal text-muted-foreground">(Boden-/Substrattemperatur)</span><Title art={art} keys={['germination']}>{''}</Title></h3>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">{germ.map(([k, v]) => <Fact key={k} label={k}>{v}</Fact>)}</dl>
          {g?.light && <p className="mt-2 text-sm">{GERM_LIGHT[g.light]}</p>}
          <ul className="mt-2 space-y-0.5 text-sm text-muted-foreground">
            {art.timing?.pre_cultivate !== 'no' && (
              <li><span className="font-medium text-foreground">Drinnen vorziehen:</span> Raumtemperatur ≈ Substrattemperatur (Anzuchterde ist meist 1–2 °C kühler als die Luft, weil Wasser verdunstet).</li>
            )}
            {(art.timing?.direct_sow_weeks || art.timing?.autumn_sow_weeks) && (
              <li><span className="font-medium text-foreground">Direktsaat:</span> Im Frühjahr ist der Boden deutlich kälter als die Luft. Ein Bodenthermometer in Saattiefe hilft.</li>
            )}
          </ul>
        </>
      )}
      {grow.length > 0 && (
        <>
          <h3 className="mb-2 mt-4 text-sm font-semibold">Wachstum <span className="font-normal text-muted-foreground">(Licht und Lufttemperatur)</span><Title art={art} keys={['light', 'temperature']}>{''}</Title></h3>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">{grow.map(([k, v]) => <Fact key={k} label={k}>{v}</Fact>)}</dl>
          {t?.heat_effect && <p className="mt-2 text-sm"><span className="text-muted-foreground">Bei Hitze: </span>{t.heat_effect}</p>}
        </>
      )}
      <Quellen art={art} keys={['germination', 'light', 'temperature']} />
      <Belege art={art} keys={['germination', 'light', 'temperature']} />
    </Section>
  )
}

/** Section title with source badge(s). */
function Title({ children, art, keys }: { children: string; art: ArtRecord | null; keys: string[] }) {
  const kinds = art ? [...new Set(keys.map((k) => art.sources?.[k]).filter(Boolean))] : []
  return <>{children}{kinds.map((k) => <SourceBadge key={k} kind={k} />)}</>
}

const RATING_CLS: Record<Rating, string> = {
  good: 'bg-green-600 text-white',
  ok: 'bg-amber-400 text-black',
  poor: 'bg-red-600 text-white',
}
const RATING_W: Record<Rating, string> = { good: 'w-full', ok: 'w-2/3', poor: 'w-1/3' }

export function SoilScale({ soil }: { soil: Record<SoilType, Rating> }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {(Object.keys(SOIL_LABELS) as SoilType[]).map((k) => (
        <li key={k} className="text-sm">
          <div className="mb-1 flex justify-between"><span>{SOIL_LABELS[k]}</span><span className="text-muted-foreground">{RATING_LABELS[soil[k]]}</span></div>
          <div className="h-2.5 rounded-full bg-muted"><div className={`h-full rounded-full ${RATING_W[soil[k]]} ${RATING_CLS[soil[k]]}`} /></div>
        </li>
      ))}
    </ul>
  )
}

const rng = (r: [number, number], unit: string) => (r[0] === r[1] ? `${r[0]} ${unit}` : `${r[0]}–${r[1]} ${unit}`)
const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 })

function Provenance({ c }: { c: Companion }) {
  if (c.source === 'recherche' || c.quelle)
    return c.quelle && /^https?:\/\//.test(c.quelle)
      ? <a href={c.quelle} target="_blank" rel="noopener noreferrer" title="Belegt – zur Quelle" className="ml-1.5 inline-block rounded-full bg-teal-100 px-1.5 py-px align-middle text-[10px] font-medium leading-4 text-teal-800 hover:underline dark:bg-teal-900/40 dark:text-teal-200">belegt ↗</a>
      : <span title={c.quelle ?? 'Belegt'} className="ml-1.5 inline-block rounded-full bg-teal-100 px-1.5 py-px align-middle text-[10px] font-medium leading-4 text-teal-800 dark:bg-teal-900/40 dark:text-teal-200">belegt</span>
  return <span title="Traditionelles Gärtnerwissen, nicht einzeln belegt" className="ml-1.5 inline-block rounded-full bg-muted px-1.5 py-px align-middle text-[10px] font-medium leading-4 text-muted-foreground">Gärtnerwissen</span>
}

function Names({ list, known }: { list: Companion[]; known: Set<string> }) {
  if (!list.length) return <p className="text-sm text-muted-foreground">–</p>
  return (
    <ul className="space-y-1.5 text-sm">
      {list.map((c) => (
        <li key={c.name}>
          {c.art && known.has(c.art)
            ? <Link href={`/art/${c.art}`} className="font-medium text-primary underline underline-offset-2">{c.name}</Link>
            : <span className="font-medium">{c.name}</span>}
          {c.why && <span className="text-muted-foreground"> – {c.why}</span>}
          <Provenance c={c} />
        </li>
      ))}
    </ul>
  )
}

const LOC: [keyof ArtRecord['location'], string][] = [
  ['outdoor', 'Freiland'], ['greenhouse', 'Gewächshaus'], ['container', 'Kübel / Balkon'], ['indoor_only', 'Nur drinnen'],
]

/** Nachbarn section; also used for placeholder species, which have nothing else. */
export function CompanionsSection({ art, known }: { art: ArtRecord; known: Set<string> }) {
  return (
    <Section title="Nachbarn">
      <div className="grid gap-4 sm:grid-cols-2">
        <div><h3 className="mb-2 text-sm font-semibold text-green-700 dark:text-green-400">✓ Gute Nachbarn</h3><Names list={art.companions.good} known={known} /></div>
        <div><h3 className="mb-2 text-sm font-semibold text-red-700 dark:text-red-400">✗ Schlechte Nachbarn</h3><Names list={art.companions.bad} known={known} /></div>
      </div>
      <SourceBadge kind={art.sources?.companions} className="!ml-0 mt-2" />
      <Quellen art={art} keys={['companions']} />
      <Belege art={art} keys={['companions']} />
    </Section>
  )
}

export function ProfileSections({ art, known }: { art: ArtRecord; known: Set<string> }) {
  const c = art.clearing
  const perPlant = art.area_m2 > 0 ? 1 / art.area_m2 : null
  return (
    <>
      <Section title="Boden">
        <SoilScale soil={art.soil} />
        {art.soil_note && <p className="mt-3 text-sm">{art.soil_note}</p>}
        {art.ph && <p className="mt-2 text-sm"><span className="text-muted-foreground">pH-Wert: </span>{fmt(art.ph[0])}–{fmt(art.ph[1])}<SourceBadge kind={art.sources?.ph} /></p>}
        <Quellen art={art} keys={['soil', 'ph']} />
        <Belege art={art} keys={['soil', 'soil_note', 'ph']} />
      </Section>
      <Section title="Größe & Platz">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Fact label="Höhe">{rng(art.height_cm, 'cm')}<SourceBadge kind={art.sources?.height_cm} /></Fact>
          <Fact label="Breite">{rng(art.spread_cm, 'cm')}<SourceBadge kind={art.sources?.spread_cm} /></Fact>
          <Fact label="Platz je Pflanze">{areaLabel(art.area_m2)}<SourceBadge kind={art.sources?.area_m2} /></Fact>
          <Fact label="Pflanzen pro m²">{perPlant ? `≈ ${fmt(perPlant)}` : '–'}</Fact>
          {art.root_depth_cm && <Fact label="Wurzeltiefe (Hauptwurzelzone)">{rng(art.root_depth_cm, 'cm')}<SourceBadge kind={art.sources?.root_depth_cm} /></Fact>}
        </dl>
        {art.area_m2 > 0 && areaSideCm(art.area_m2) < art.spread_cm[1] && (
          <p className="mt-3 text-sm text-muted-foreground">
            Platz je Pflanze = Abstand in der Reihe × Reihenabstand, als Quadrat umgerechnet. In der Reihe stehen die Pflanzen enger,
            als sie breit werden, und wachsen zusammen; der breitere Reihenabstand gibt ihnen den Platz.
          </p>
        )}
        <Quellen art={art} keys={['height_cm', 'spread_cm', 'area_m2', 'root_depth_cm']} />
        <Belege art={art} keys={['height_cm', 'spread_cm', 'area_m2', 'root_depth_cm']} />
      </Section>
      <Section title="Standort">
        <ul className="flex flex-wrap gap-2 text-sm">
          {LOC.map(([k, l]) => {
            const gh = k === 'greenhouse' ? art.greenhouse_use : null
            const on = gh ? !gh.modes.includes('not_useful') : art.location[k]
            const label = gh && on ? `${l}: ${gh.modes.map((m) => GH_MODE[m]).join(', ')}` : l
            return (
              <li key={k} className={`rounded-full border px-3 py-1 ${on ? 'border-green-600/40 bg-green-100 text-green-900 dark:bg-green-900/30 dark:text-green-100' : 'text-muted-foreground line-through'}`}>
                {on ? '✓' : '✗'} {label}
              </li>
            )
          })}
        </ul>
        {art.greenhouse_use?.note && <p className="mt-3 text-sm"><span className="text-muted-foreground">Gewächshaus / Folientunnel: </span>{art.greenhouse_use.note}</p>}
        <SourceBadge kind={art.sources?.location} className="!ml-0 mt-2" />
        <Quellen art={art} keys={['location', 'greenhouse_use']} />
        <Belege art={art} keys={['location', 'greenhouse_use']} />
      </Section>
      <Section title="Pikieren">
        {art.pricking.needed ? (
          <div className="space-y-2 text-sm">
            <p><strong>Pikieren nötig.</strong><SourceBadge kind={art.sources?.pricking} /></p>
            {art.pricking.when && <p><span className="text-muted-foreground">Wann: </span>{art.pricking.when}</p>}
            {art.pricking.how && <p><span className="text-muted-foreground">Wie: </span>{art.pricking.how}</p>}
          </div>
        ) : (
          <p className="text-sm">Pikieren nicht nötig.<SourceBadge kind={art.sources?.pricking} /></p>
        )}
        <Quellen art={art} keys={['pricking']} />
        <Belege art={art} keys={['pricking']} />
      </Section>
      <CompanionsSection art={art} known={known} />
      <Section title="Abräumen & Kompost">
        <p className="text-sm font-medium">{CLEARING_LABELS[c.method]}<SourceBadge kind={art.sources?.clearing} /></p>
        {c.note && <p className="mt-1 text-sm">{c.note}</p>}
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <CompostBox title="Gesunde Pflanzenreste" icon={c.compost === 'no' ? '✗' : '✓'} bad={c.compost === 'no'} text={COMPOST_LABELS[c.compost]} />
          <CompostBox
            title="Kranke Pflanzenreste"
            icon={c.compost_diseased === 'yes' ? '✓' : c.compost_diseased === 'hot_only' ? '♨' : '✗'}
            bad={c.compost_diseased === 'no'}
            text={c.compost_diseased === 'hot_only' ? 'Heißkompost' : c.compost_diseased === 'no' ? 'Restmüll' : COMPOST_DISEASED_LABELS[c.compost_diseased]}
          />
        </div>
        {c.compost_note && <p className="mt-3 text-sm">{c.compost_note}</p>}
        <Quellen art={art} keys={['clearing']} />
        <Belege art={art} keys={['clearing']} />
      </Section>
    </>
  )
}

function CompostBox({ title, icon, text, bad }: { title: string; icon: string; text: string; bad: boolean }) {
  return (
    <div className={`flex items-center gap-3 rounded-xl border p-3 ${bad ? 'border-red-500/40 bg-red-50 dark:bg-red-950/30' : 'border-green-600/30 bg-green-50 dark:bg-green-950/30'}`}>
      <span className="text-2xl" aria-hidden>{icon}</span>
      <div><div className="text-xs uppercase tracking-wide text-muted-foreground">{title}</div><div className="text-sm font-medium">{text}</div></div>
    </div>
  )
}

export { Title }

const REVIEW = {
  platzhalter: { label: 'Platzhalter – nicht recherchiert', long: 'Platzhalter – noch nicht recherchiert.', cls: 'border-sky-400/60 bg-sky-50 text-sky-900 dark:bg-sky-950/30 dark:text-sky-200' },
  entwurf: { label: 'Entwurf', long: 'Entwurf – noch nicht von Hand geprüft.', cls: 'border-amber-400/60 bg-amber-50 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200' },
  recherchiert: { label: 'Recherchiert & gegengeprüft (KI)', long: 'Recherchiert & gegengeprüft (KI) – noch nicht von Hand geprüft.', cls: 'border-emerald-500/40 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200' },
  geprueft: { label: 'Von Hand geprüft', long: 'Von Hand geprüft.', cls: 'border-green-600/50 bg-green-100 text-green-900 dark:bg-green-900/30 dark:text-green-100' },
} as const

export function ReviewNotice({ art, compact = false }: { art: ArtRecord; compact?: boolean }) {
  const st = art.review?.status
  if (!st || !REVIEW[st]) return null
  const m = REVIEW[st]
  const when = art.review?.checked_on ? ` (${art.review.checked_on})` : ''
  if (compact)
    return <span title={art.review?.note} className={`mb-2 inline-block rounded-full border px-2 py-0.5 text-[11px] ${m.cls}`}>{m.label}</span>
  return (
    <div className={`rounded-xl border px-4 py-2.5 text-sm ${m.cls}`}>
      <strong>{m.long}</strong>{when}
      {art.review?.note && <span className="ml-1">{art.review.note}</span>}
    </div>
  )
}
