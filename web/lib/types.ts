// Shape of one data/<id>.json file (German-language seed database).
export type SourceKind = 'tuete' | 'recherche' | 'schaetzung'

export type SeedRecord = {
  id: string
  fotos: string[]
  pid: string
  /** taxon slug -> data/arten/<art>.json */
  art: string
  display_pid: string
  alias: string
  scientific_name: string
  category: string // "Familie, Gattung"
  origin: string
  common_names: { name: string; lang: string }[]
  thresholds: {
    max_light_mmol: number | null
    min_light_mmol: number | null
    max_light_lux: number | null
    min_light_lux: number | null
    max_temp: number | null
    min_temp: number | null
    max_env_humid: number | null
    min_env_humid: number | null
    max_soil_moist: number | null
    min_soil_moist: number | null
    max_soil_ec: number | null
    min_soil_ec: number | null
  }
  care: {
    light: string
    watering: string
    soil: string
    soil_ph: string
    fertilization: string
    pruning: string
  }
  seed: {
    brand: string
    variety: string
    ean: string
    lot: string
    packed: string
    expiry: string | null
    sow_indoor_months: number[]
    sow_outdoor_months: number[]
    harvest_months: number[]
    row_spacing_cm: number | null
    plant_spacing_cm: number | null
    depth_cm: number | null
    days_to_harvest: number | null
    quantity: string
    hardiness: string
  }
  anbau: Record<string, string> // temp_keimung, giessen, pflege, schaedlinge, ... (see ANBAU_LABELS)
  /** field path ("seed.ean", "care.soil", ...) -> where the value came from */
  sources: Record<string, SourceKind | null>
  urls: string[]
  notes: string
  quellen: Record<string, string | string[]>
}

/** Row used by list/catalog views (small, serializable to the client). */
export type SeedSummary = {
  id: string
  art: string
  name: string // display_pid
  variety: string
  brand: string // short brand (text before " (")
  scientificName: string
  family: string
  genus: string
  commonNames: { name: string; lang: string }[]
  sowIndoor: number[]
  sowOutdoor: number[]
  harvest: number[]
  daysToHarvest: number | null
  hardiness: string
  minTemp: number | null
  maxTemp: number | null
  expiry: string | null
  expired: boolean
  rowSpacingCm: number | null
  plantSpacingCm: number | null
  /** normalised variety key; same key within an art = same variety (duplicate packets) */
  varietyKey: string
  photo: string | null // first photo basename, served at /fotos/<name>.jpg if present
  /** share of fields by source, for quality filtering */
  quality: { tuete: number; recherche: number; schaetzung: number }
}

export const ANBAU_LABELS: Record<string, string> = {
  temp_keimung: 'Keimtemperatur',
  temp_pflanze: 'Temperatur (Pflanze)',
  bodentemp: 'Bodentemperatur',
  giessen: 'Gießen',
  bodenfeuchte: 'Bodenfeuchte',
  boden_art: 'Bodenart',
  boden_struktur: 'Bodenstruktur',
  naehrstoffe: 'Nährstoffe',
  saat_feuchte: 'Saat: Feuchte',
  saat_umgebung: 'Saat: Umgebung',
  saat_nordelsass: 'Saat im Nordelsass (7b)',
  pflege: 'Pflege',
  stuetzen: 'Stützen',
  ernte_zeit: 'Erntezeit',
  ernte_reife: 'Erntereife',
  standort_gewaechshaus: 'Standort Gewächshaus',
  standort_freiland: 'Standort Freiland',
  abraeumen: 'Abräumen',
  schaedlinge: 'Schädlinge',
  krankheiten: 'Krankheiten',
  vorbeugung: 'Vorbeugung',
  massnahmen: 'Maßnahmen',
}

export const MONTHS_DE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'] as const

// ---------- Species layer (data/arten/<art>.json, see data/arten/SCHEMA.md) ----------
export type Rating = 'good' | 'ok' | 'poor'
export type SoilType = 'sand' | 'loam' | 'clay' | 'humus'
export type WeekRange = [number, number] | null
export type Companion = {
  art: string | null
  name: string
  why: string
  /** schema v2: per-entry provenance */
  source?: 'recherche' | 'volkswissen' | 'schaetzung'
  quelle?: string | null
}
export type HarvestWindow = { anchor: 'last_frost' | 'first_frost'; weeks: [number, number] }
export type ClimateNeeds = {
  heat: 'low' | 'medium' | 'high'
  min_july_mean_c: number | null
  min_frost_free_days: number | null
  winter_min_c: number | null
}

export type GreenhouseMode = 'summer_heat' | 'early_spring' | 'autumn_winter' | 'overwinter' | 'not_useful'

export type ArtRecord = {
  art: string
  taxon: string
  synonyms: string[]
  name_de: string
  family: string
  lifecycle: 'annual' | 'biennial' | 'perennial'
  frost: 'tender' | 'half_hardy' | 'hardy'
  location: { outdoor: boolean; greenhouse: boolean; container: boolean; indoor_only: boolean }
  soil: Record<SoilType, Rating>
  soil_note: string
  ph: [number, number] | null
  height_cm: [number, number]
  spread_cm: [number, number]
  area_m2: number
  /** v2.2: main root zone in cm [min, max] */
  root_depth_cm?: [number, number] | null
  timing: {
    pre_cultivate: 'required' | 'optional' | 'no'
    indoor_sow_weeks: WeekRange
    transplant_weeks: WeekRange
    direct_sow_weeks: WeekRange
    autumn_sow_weeks: WeekRange
    weeks_to_transplant: WeekRange
    min_soil_temp_c: number | null
  }
  /** schema v2 (optional until every record is migrated) */
  harvest_windows?: HarvestWindow[]
  days_to_harvest?: [number, number] | null
  climate_needs?: ClimateNeeds
  /** schema v2.1 (optional until the sweep is done) */
  germination?: {
    min_c: number | null
    opt_c: [number, number] | null
    max_c: number | null
    days: [number, number] | null
    light: 'light' | 'dark' | 'neutral' | null
  } | null
  light?: 'full_sun' | 'sun_partial' | 'partial_shade' | null
  temperature?: { growth_opt_c: [number, number] | null; heat_stress_c: number | null; heat_effect?: string | null } | null
  greenhouse_use?: { modes: GreenhouseMode[]; note: string } | null
  pricking: { needed: boolean; when: string; how: string }
  companions: { good: Companion[]; bad: Companion[] }
  clearing: {
    method: 'pull' | 'cut_at_ground' | 'leave_roots' | 'perennial_cutback' | 'harvest_whole'
    note: string
    compost: 'yes' | 'chopped' | 'no'
    compost_diseased: 'yes' | 'hot_only' | 'no'
    compost_note: string
  }
  sources: Record<string, SourceKind>
  quellen: Record<string, string | string[]>
  updated: string
  belege?: Record<string, { url: string; quote: string }[]>
  review?: {
    status: 'entwurf' | 'platzhalter' | 'recherchiert' | 'geprueft'
    note: string
    checked_by?: 'ki' | 'mensch'
    checked_on?: string
    /** field groups checked by hand (from data/reviews/<art>.json) */
    fields?: string[]
  }
}

/**
 * Placeholder species (review.status "platzhalter"): only taxon, names, family, lifecycle, frost and companions are
 * meaningful; location/soil/timing/pricking/clearing/... are null at runtime. Never read them without this check.
 */
export const isPlaceholder = (r: Pick<ArtRecord, 'review'> | null | undefined): boolean => r?.review?.status === 'platzhalter'

/** Small client-safe subset of ArtRecord for catalog filtering. null fields = art record not written yet. */
export type ArtSummary = {
  art: string
  taxon: string
  nameDe: string
  family: string
  hasProfile: boolean
  soil: Record<SoilType, Rating> | null
  indoorOnly: boolean
  location: ArtRecord['location'] | null
  frost: ArtRecord['frost'] | null
  lifecycle: ArtRecord['lifecycle'] | null
  heightCm: [number, number] | null
  spreadCm: [number, number] | null
  areaM2: number | null
  timing: ArtRecord['timing'] | null
  preCultivate: ArtRecord['timing']['pre_cultivate'] | null
  harvestWindows: HarvestWindow[] | null
  daysToHarvest: [number, number] | null
  climateNeeds: ClimateNeeds | null
  /** schema v2.1: greenhouse modes and heat limit (null until researched) */
  greenhouseModes: GreenhouseMode[] | null
  heatStressC: number | null
  heatEffect: string | null
  reviewStatus: 'entwurf' | 'platzhalter' | 'recherchiert' | 'geprueft' | null
  reviewCheckedOn?: string | null
  reviewBy?: 'ki' | 'mensch' | null
  compost: ArtRecord['clearing']['compost'] | null
  compostDiseased: ArtRecord['clearing']['compost_diseased'] | null
  companionsGood: string[] // art slugs
  companionsBad: string[]
}

/** One catalog entry = one art with its varieties; each variety = 1..n packets. */
export type ArtGroup = {
  art: ArtSummary
  varieties: { key: string; variety: string; packets: SeedSummary[] }[]
  packetCount: number
}

export const SOIL_LABELS: Record<SoilType, string> = { sand: 'Sand', loam: 'Lehm', clay: 'Ton', humus: 'Humus' }
export const RATING_LABELS: Record<Rating, string> = { good: 'gut', ok: 'mäßig', poor: 'ungeeignet' }
export const FROST_LABELS = { tender: 'frostempfindlich', half_hardy: 'bedingt frosthart', hardy: 'frosthart' } as const
export const LIFECYCLE_LABELS = { annual: 'einjährig', biennial: 'zweijährig', perennial: 'mehrjährig' } as const
export const CLEARING_LABELS = {
  pull: 'Ausreißen (mit Wurzel)',
  cut_at_ground: 'Bodennah abschneiden, Wurzeln im Boden lassen',
  leave_roots: 'Wurzeln im Boden lassen (Gründüngung)',
  perennial_cutback: 'Mehrjährig: zurückschneiden statt abräumen',
  harvest_whole: 'Wird bei der Ernte ganz entnommen',
} as const
export const COMPOST_LABELS = { yes: 'ja', chopped: 'ja, zerkleinert', no: 'nein' } as const
export const COMPOST_DISEASED_LABELS = { yes: 'ja', hot_only: 'nur Heißkompost (>60 °C)', no: 'nein, Restmüll' } as const
