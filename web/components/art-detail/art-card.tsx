import { ReviewNotice } from './profile'
import Link from 'next/link'
import { areaLabel } from '@/lib/climate'
import { COMPOST_DISEASED_LABELS, COMPOST_LABELS, RATING_LABELS, SOIL_LABELS, type ArtRecord, type SoilType } from '@/lib/types'

/** Compact art profile for the packet page. */
export function ArtProfileSummary({ art }: { art: ArtRecord }) {
  const best = (Object.keys(SOIL_LABELS) as SoilType[]).filter((k) => art.soil[k] === 'good').map((k) => SOIL_LABELS[k])
  const poor = (Object.keys(SOIL_LABELS) as SoilType[]).filter((k) => art.soil[k] === 'poor').map((k) => SOIL_LABELS[k])
  const r = (x: [number, number]) => (x[0] === x[1] ? `${x[0]}` : `${x[0]}–${x[1]}`)
  const rows: [string, string][] = [
    ['Boden', `${best.length ? `gut: ${best.join(', ')}` : RATING_LABELS.ok}${poor.length ? `; ungeeignet: ${poor.join(', ')}` : ''}${art.ph ? ` · pH ${art.ph[0]}–${art.ph[1]}` : ''}`],
    ['Größe', `${r(art.height_cm)} cm hoch, ${areaLabel(art.area_m2)} je Pflanze`],
    ['Pikieren', art.pricking.needed ? 'nötig' : 'nicht nötig'],
    ['Gute Nachbarn', art.companions.good.map((c) => c.name).join(', ') || '–'],
    ['Schlechte Nachbarn', art.companions.bad.map((c) => c.name).join(', ') || '–'],
    ['Kompost', `gesund: ${COMPOST_LABELS[art.clearing.compost]}; krank: ${COMPOST_DISEASED_LABELS[art.clearing.compost_diseased]}`],
  ]
  return (
    <div>
      <ReviewNotice art={art} compact />
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[9rem_1fr]">
        {rows.map(([k, v]) => (<div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></div>))}
      </dl>
      <Link href={`/art/${art.art}`} className="mt-3 inline-block text-sm text-primary underline underline-offset-2">Vollständiges Artprofil →</Link>
    </div>
  )
}
