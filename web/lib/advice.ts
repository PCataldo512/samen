// Deterministic cultivation warnings for a species in the chosen climate. See SCHEMA.md "Climate model".
import { anchorsFor, frostFreeDays, type Climate } from './climate'
import type { ArtSummary } from './types'

export type AdviceLevel = 'info' | 'warn' | 'critical'
export type Advice = {
  id: 'greenhouse' | 'heat_glass' | 'season_short' | 'winter_protection' | 'pre_cultivate' | 'no_climate_data'
  level: AdviceLevel
  title: string
  detail: string
}

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 })

export function adviceFor(art: ArtSummary | null, c: Climate): Advice[] {
  const out: Advice[] = []
  const n = art?.climateNeeds
  if (!art || !n) {
    return [{ id: 'no_climate_data', level: 'info', title: 'Keine Klimaansprüche hinterlegt', detail: 'Für diese Art fehlen noch Angaben zu Wärmebedarf und Saisonlänge.' }]
  }
  if (n.min_july_mean_c != null && c.july_mean_c != null && c.july_mean_c < n.min_july_mean_c) {
    const gap = n.min_july_mean_c - c.july_mean_c
    if (c.greenhouse)
      out.push({
        id: 'greenhouse',
        level: 'info',
        title: 'Ins Gewächshaus',
        detail: `Juli-Mittel hier ${fmt(c.july_mean_c)} °C, die Art braucht etwa ${fmt(n.min_july_mean_c)} °C. Im Gewächshaus oder Folientunnel anbauen, nicht im Freiland.`,
      })
    else out.push({
      id: 'greenhouse',
      level: gap >= 2 ? 'critical' : 'warn',
      title: 'Gewächshaus oder Folientunnel empfohlen',
      detail: `Juli-Mittel hier ${fmt(c.july_mean_c)} °C, die Art braucht etwa ${fmt(n.min_july_mean_c)} °C. Im Freiland nur an sehr warmen, geschützten Stellen.`,
    })
  }
  if (n.min_frost_free_days != null) {
    const a = anchorsFor(art, c)
    const days = frostFreeDays({ ...c, lastFrost: a.lastFrost, firstFrost: a.firstFrost })
    if (days < n.min_frost_free_days) {
      out.push({
        id: 'season_short',
        level: n.min_frost_free_days - days > 21 ? 'critical' : 'warn',
        title: 'Saison im Freiland knapp',
        detail: `Frostfreie Zeit hier ca. ${days} Tage, benötigt werden ca. ${n.min_frost_free_days}. Vorziehen, früh reifende Sorten oder Anbau unter Glas.`,
      })
    }
  }
  if (n.winter_min_c != null && c.winter_min_c != null && c.winter_min_c < n.winter_min_c) {
    out.push({
      id: 'winter_protection',
      level: 'warn',
      title: 'Winterschutz nötig',
      detail: `Übliches Wintertief hier ${fmt(c.winter_min_c)} °C, die Pflanze verträgt etwa ${fmt(n.winter_min_c)} °C. Abdecken, ins Haus holen oder im Frühjahr säen.`,
    })
  }
  const modes = art.greenhouseModes ?? []
  if (c.greenhouse && art.heatStressC != null && modes.length && !modes.includes('summer_heat') && !modes.includes('not_useful')) {
    out.push({
      id: 'heat_glass',
      level: 'info',
      title: 'Im Sommer nicht unter Glas',
      detail: `Ab etwa ${fmt(art.heatStressC)} °C${art.heatEffect ? `: ${art.heatEffect}` : ' leidet die Pflanze'}. Unter Glas wird es im Sommer schnell heißer. Gewächshaus von Herbst bis Frühjahr nutzen und gut lüften.`,
    })
  }
  if (art.preCultivate === 'required') {
    out.push({
      id: 'pre_cultivate',
      level: 'info',
      title: 'Muss vorgezogen werden',
      detail: 'Aussaat drinnen oder unter Glas, Auspflanzen erst nach dem letzten Frost.',
    })
  }
  return out
}
