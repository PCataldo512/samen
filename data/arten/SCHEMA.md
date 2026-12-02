# Species records (`data/arten/<art>.json`), schema v2

One file per taxon (species or cultivar group). Every packet `data/<id>.json` points at its taxon
through the field `"art"`. Data that is specific to a variety or a packet stays in the packet;
knowledge that holds for the whole taxon lives here. Keys are English and enum values are
machine-readable. Free text is German.

```jsonc
{
  "art": "solanum-lycopersicum",          // slug = file name, ^[a-z0-9-]+$
  "taxon": "Solanum lycopersicum",
  "synonyms": ["Lycopersicon lycopersicum"],
  "name_de": "Tomate",
  "family": "Solanaceae",
  "lifecycle": "annual",                   // annual | biennial | perennial
  "frost": "tender",                       // tender (damaged at 0 °C) | half_hardy (to about -5 °C) | hardy (below -5 °C)

  "location": { "outdoor": true, "greenhouse": true, "container": true, "indoor_only": false },
  "soil": { "sand": "ok", "loam": "good", "clay": "ok", "humus": "good" },   // good | ok | poor
  "soil_note": "German text",
  "ph": [6.0, 6.8],
  "height_cm": [100, 200],
  "spread_cm": [50, 70],
  "area_m2": 0.5,
  // Main root zone in open garden soil (where most roots take up water and nutrients), not the maximum depth single
  // roots can reach. Used for bed/container depth and watering. Schema v2.2.
  "root_depth_cm": [45, 60],

  // Weeks relative to the climate anchors (see "Climate model"); negative = before.
  "timing": {
    "pre_cultivate": "required",           // required | optional | no
    "indoor_sow_weeks": [-9, -6],          // relative to last_frost
    "transplant_weeks": [0, 3],            // relative to last_frost
    "direct_sow_weeks": null,              // spring/summer outdoor sowing, relative to last_frost
    "autumn_sow_weeks": null,              // late-summer/autumn sowing, relative to first_frost
    "weeks_to_transplant": [6, 8],
    "min_soil_temp_c": 12                  // practical minimum soil temperature for sowing (may be above germination.min_c)
  },

  // Harvest windows in the user's climate. Each window is relative to one anchor.
  // Spring/summer crops: anchor last_frost. Autumn crops and overwintering: anchor first_frost
  // (weeks may be > 20 for harvest in the following spring).
  "harvest_windows": [{ "anchor": "last_frost", "weeks": [10, 22] }],
  // Typical days from sowing (direct sowing) or from planting out (pre-cultivated) to the first harvest.
  "days_to_harvest": [70, 90],

  // Climate needs, used for warnings ("Gewächshaus empfohlen", "Winterschutz nötig", ...).
  "climate_needs": {
    "heat": "high",                         // low | medium | high
    "min_july_mean_c": 18,                  // below this July mean temperature, recommend a greenhouse/tunnel; null = no limit
    "min_frost_free_days": 110,             // frost-free days needed outdoors from planting to the end of the main harvest
    "winter_min_c": null                    // lowest temperature the plant survives (perennials, overwintering sowings); null = not overwintered
  },

  // Germination (schema v2.1). Soil temperature in °C.
  "germination": {
    "min_c": 10,                            // below this hardly any germination
    "opt_c": [20, 25],                      // optimum range
    "max_c": 35,                            // above this germination fails or drops sharply; null = no relevant limit known
    "days": [6, 12],                        // days to emergence at optimum temperature
    "light": "neutral"                      // light (Lichtkeimer: do not cover / cover thinly) | dark (Dunkelkeimer) | neutral
  },
  // Light need at the growing site.
  "light": "full_sun",                      // full_sun (6+ h direct sun) | sun_partial (sun to partial shade) | partial_shade (3-6 h)
  // Air temperature for growth (°C).
  "temperature": {
    "growth_opt_c": [20, 27],               // optimum daytime air temperature
    "heat_stress_c": 32,                    // above this: flower drop, bolting, bitterness, poor fruit set ...; null = no relevant limit
    "heat_effect": "German text"            // what happens above heat_stress_c (e.g. "Blütenabwurf, schlechter Fruchtansatz")
  },
  // How an (unheated) greenhouse or polytunnel helps this crop. Cool-season crops are not "impossible" under glass:
  // they are grown there in autumn, winter and early spring, not in summer.
  "greenhouse_use": {
    "modes": ["summer_heat"],               // any of: summer_heat (needs the extra warmth in summer) | early_spring (earlier start)
                                            //   | autumn_winter (autumn/winter crop under glass) | overwinter (overwinters safely under glass)
                                            //   | not_useful
    "note": "German text"                   // practical hint, e.g. "im Sommer zu heiß: Blütenabwurf; Lüften für Bestäuber"
  },

  "pricking": { "needed": true, "when": "German text", "how": "German text" },

  // Each companion has its own provenance.
  //   source "recherche":  quelle = URL that states the relation (also in belege["companions"])
  //   source "volkswissen": no source found; common gardening lore, quelle = null
  "companions": {
    "good": [{ "art": "ocimum-basilicum", "name": "Basilikum", "why": "German text", "source": "recherche", "quelle": "https://..." }],
    "bad":  [{ "art": "solanum-tuberosum", "name": "Kartoffel", "why": "German text", "source": "volkswissen", "quelle": null }]
  },

  "clearing": {
    "method": "pull",                      // pull | cut_at_ground | leave_roots | perennial_cutback | harvest_whole
    "note": "German text",
    "compost": "chopped",                  // yes | chopped | no
    "compost_diseased": "no",              // yes | hot_only | no
    "compost_note": "German text"
  },

  // Provenance per field: recherche (backed by belege) | schaetzung (estimate)
  "sources": { "soil": "recherche", "timing": "recherche", "...": "..." },
  "quellen": { "soil": ["https://..."] },
  // Evidence: for each field marked "recherche", at least one verbatim quote (original language,
  // 20-300 characters) from the page at url that supports the value.
  // scripts/check-belege.mjs re-fetches the URL and checks that the quote is on the page.
  "belege": { "soil": [{ "url": "https://...", "quote": "Tomatoes grow best in ..." }] },

  "updated": "2026-11-30",
  "review": {
    "status": "recherchiert",               // platzhalter | entwurf | recherchiert | geprueft
    "note": "German text",
    "checked_by": "ki",                     // ki | mensch
    "checked_on": "2026-11-30"
  }
}
```

`review.status`:

- `platzhalter`: placeholder, see "Placeholders" below.
- `entwurf`: compiled without verified sources.
- `recherchiert`: every `recherche` field has a quote. The quotes were checked against the page by
  script, and an independent second agent confirmed that each quote supports its value. Fields
  that failed the check are downgraded to `schaetzung`.
- `geprueft`: checked by a person.

## Placeholders (`review.status` = `platzhalter`)

A species that only occurs as a companion of other species (no packet yet, not researched) gets a
short placeholder record under its own slug, so that every `companions[].art` slug resolves to a
page and an API record. It is a normal JSON file with the same keys as above:

- Filled: `art`, `taxon`, `synonyms`, `name_de`, `family`, `lifecycle`, `frost` (well-known botanical
  facts) and `companions`. Companion entries may mirror relations stated in other species files
  (same `source`/`quelle`; `why` says where it was taken from).
- `null`: `location`, `soil`, `soil_note`, `ph`, `height_cm`, `spread_cm`, `area_m2`, `root_depth_cm`, `timing`,
  `days_to_harvest`, `climate_needs`, `pricking`, `clearing`. `harvest_windows` is `[]`.
- Every entry in `sources` is `schaetzung` (never `recherche`), `quellen` and `belege` are empty.
- `review` = `{ "status": "platzhalter", "note": "Platzhalter: noch keine Tüte und nicht recherchiert. ...", "checked_by": "ki", "checked_on": "<date>" }`.

**Overwrite rule:** when a packet with this botanical name is added (`art` = the placeholder's slug)
and the profile has been researched per `RESEARCH_GUIDE.md`, the placeholder file is overwritten in
place (same slug, same file name) by the full record. Do not create a second file. Until then:

- The catalog, calendar and packet pages ignore the placeholder (they list only species with packets);
  its `/art/<slug>` page shows a placeholder notice and the companions.
- `validate-arten.mjs` accepts the status, and fails when a placeholder has a `recherche` source or
  `belege`, and warns when a packet already points at a placeholder.
- The API (`api/v1/arten.json`) includes placeholders, see `web/API.md`.

## Climate model

A climate profile (see `web/lib/climate-presets.json`) has two anchors. All presets are computed the
same way by `web/scripts/compute-climate-presets.py` from Meteostat daily station data, 1991-2020,
using only stations with at least 20 usable years:

- `last_frost`, the **safe last spring frost**: the date after which frost-tender plants can be
  planted out. It is the day after which, in 9 of 10 years, no night with Tmin <= +2 °C at 2 m
  follows. On clear nights +2 °C at 2 m corresponds to about 0 °C at ground level (ground frost).
  Nordelsass (Strasbourg): 7 May, mean last air frost (Tmin <= 0 °C) 8 Apr.
- `first_frost`, the **mean** first autumn frost (Tmin <= 0 °C); years without autumn frost count
  as 31 Dec. Nordelsass: 31 Oct.

Every preset also stores the mean last air frost (`mean_last_frost`), `july_mean_c` (mean of the
July daily means), `winter_min_c` (mean annual absolute minimum), the derived USDA `zone` and the
station.

Calendar computation:

- indoor sowing, transplanting and direct sowing = `last_frost + timing.*_weeks`
- autumn sowing = `first_frost + timing.autumn_sow_weeks`
- harvest = `harvest_windows`, each relative to its own anchor

The months printed on a packet are **not** used to compute calendars. Packets come from different
climates (Italy, France, Germany), so their months only appear in the "laut Tüte" view.

Warnings for the chosen climate (`web/lib/advice.ts`):

| Rule | Trigger |
|---|---|
| Greenhouse recommended | `climate_needs.min_july_mean_c` > climate `july_mean_c` |
| Season too short outdoors | frost-free days (first_frost - last_frost) < `climate_needs.min_frost_free_days` |
| Winter protection | `winter_min_c` of the plant is not null and > climate `winter_min_c` |
| Pre-cultivation needed | `timing.pre_cultivate` = required (indoors or under glass) |
| Too hot under glass in summer (greenhouse toggle on) | `temperature.heat_stress_c` set, `greenhouse_use.modes` without `summer_heat`/`not_useful` |

Greenhouse toggle ("Ich habe ein unbeheiztes Gewächshaus / einen Folientunnel", localStorage
`samen.greenhouse`): for an art whose `greenhouse_use.modes` contains `early_spring` or `summer_heat`,
`last_frost` moves 28 days earlier; with `autumn_winter` or `overwinter`, `first_frost` moves 28 days
later. This is an estimate at the low end of Penn State Extension
(https://extension.psu.edu/high-tunnel-production: "transplant the crop about four to six weeks earlier",
"up to six weeks after the first outdoor frost"). The shifted anchors also feed the season-length rule,
and the greenhouse warning becomes an info ("Ins Gewächshaus").

## Size

Space per plant = the packet's `row_spacing_cm × plant_spacing_cm` when both are set, otherwise
`area_m2` from the species record.

## Dedup

The catalog groups packets by `art`. Within one art, packets with the same normalised
`seed.variety` count as one variety ("2 Tüten").
