// Shape of one data/<id>.json file (German-language seed database).
export type SourceKind = 'tuete' | 'recherche' | 'schaetzung'

export type SeedRecord = {
  id: string
  fotos: string[]
  pid: string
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
