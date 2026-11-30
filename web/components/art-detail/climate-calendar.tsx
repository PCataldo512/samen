'use client'
import { SowingCalendar } from '@/components/sowing-calendar'
import { useClimate } from '@/components/climate/climate-context'
import { REFERENCE_CLIMATE, anchorsFor, computeCalendar, fmtDay, weekWindow } from '@/lib/climate'
import type { ArtSummary, SeedSummary, WeekRange } from '@/lib/types'

function win(anchor: string, w: WeekRange) {
  const r = weekWindow(anchor, w)
  return r ? `${fmtDay(r[0])} – ${fmtDay(r[1])}` : null
}

export function ClimateCalendar({ packet, art }: { packet: SeedSummary | null; art: ArtSummary }) {
  const { climate } = useClimate()
  const t = art.timing
  const isRef = climate.id === REFERENCE_CLIMATE.id
  const cal = packet ? computeCalendar(packet, art, climate) : null
  const a = anchorsFor(art, climate)
  const lines: string[] = []
  if (t) {
    const ind = t.pre_cultivate !== 'no' ? win(a.lastFrost, t.indoor_sow_weeks) : null
    const tr = win(a.lastFrost, t.transplant_weeks)
    const dir = win(a.lastFrost, t.direct_sow_weeks)
    const aut = win(a.firstFrost, t.autumn_sow_weeks)
    if (ind) lines.push(`Vorziehen ab ca. ${ind}${tr ? `, auspflanzen ${tr}` : ''}`)
    else if (tr) lines.push(`Auspflanzen ${tr}`)
    if (dir) lines.push(`Direktsaat ${dir}`)
    if (aut) lines.push(`Herbstaussaat ${aut}`)
    if (t.pre_cultivate === 'optional') lines.push('Vorziehen ist optional')
  }
  for (const h of art.harvestWindows ?? []) {
    const w = win(h.anchor === 'first_frost' ? (h.weeks && h.weeks[0] >= 20 ? climate.firstFrost : a.firstFrost) : a.lastFrost, h.weeks)
    if (w) lines.push(`Ernte ca. ${w}`)
  }
  if (art.daysToHarvest) lines.push(`Von der Aussaat bis zur Ernte: ${art.daysToHarvest[0]}–${art.daysToHarvest[1]} Tage`)
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Klima: <strong>{climate.name}</strong> (letzter Frost {fmtDay(new Date(Date.UTC(2025, +climate.lastFrost.slice(0, 2) - 1, +climate.lastFrost.slice(3))))})
        {isRef ? ' – Referenzklima.' : ' – Termine sind auf dein Klima umgerechnet.'}
        {(a.spring || a.autumn) && ` Mit unbeheiztem Gewächshaus/Folientunnel ${[a.spring && 'im Frühjahr ca. 4 Wochen früher', a.autumn && 'im Herbst ca. 4 Wochen länger'].filter(Boolean).join(' und ')} (Schätzung).`}
      </p>
      {cal ? (
        <SowingCalendar sowIndoor={cal.sowIndoor} transplant={t ? cal.transplant : undefined} sowOutdoor={cal.sowOutdoor} harvest={cal.harvest} />
      ) : (
        <p className="text-sm text-muted-foreground">Keine Tüte für diese Art erfasst.</p>
      )}
      {lines.length > 0 && (
        <ul className="list-disc space-y-0.5 pl-5 text-sm">
          {lines.map((l) => <li key={l}>{l}</li>)}
        </ul>
      )}
      {t && (t.weeks_to_transplant || t.min_soil_temp_c != null) && (
        <dl className="flex flex-wrap gap-x-8 gap-y-1 text-sm">
          {t.weeks_to_transplant && (
            <div><dt className="inline text-muted-foreground">Jungpflanzenalter: </dt><dd className="inline">{t.weeks_to_transplant[0]}–{t.weeks_to_transplant[1]} Wochen</dd></div>
          )}
          {t.min_soil_temp_c != null && (
            <div><dt className="inline text-muted-foreground">Aussaat ab Bodentemperatur: </dt><dd className="inline">{t.min_soil_temp_c} °C</dd></div>
          )}
        </dl>
      )}
    </div>
  )
}
