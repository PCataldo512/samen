# Samen-Datenbank: read-only API v1

Static JSON/CSV files that are rebuilt on every push to `main` and served by GitHub Pages.
There is no server, no authentication and no write access. Clients poll and cache the files.

Base URL: `https://pcataldo512.github.io/samen/api/v1/`

| File | Content |
|---|---|
| `index.json` | Manifest: `version`, `generated` (ISO 8601 UTC), `counts`, `files.<name>.sha256` and `bytes`, `data_sha256` (hash over all data files) |
| `arten.json` | Array of species records (schema: `SCHEMA.md`) plus `packets` (ids, variety, brand, expiry) and `aggregates` derived from the packets |
| `tueten.json` | Array of all seed packets, raw `data/<id>.json` records including the `art` link |
| `inventar.csv` | The packets as the 46-column inventory list of gewaechshaus M2: UTF-8 with BOM, `;`, CRLF, one row per packet, `id` = packet id |
| `klima.json` | Climate presets: `rule`, `method` (data source and licence), `presets[]` with `id`, `lastFrost`/`firstFrost` (MM-DD calendar anchors), `mean_last_frost`, `july_mean_c`, `winter_min_c`, `zone`, `station`, `sources` |
| `SCHEMA.md` | Species schema and climate model |

## Recommended client setup (server/backend)

- Sync in a background job, never during a user request: poll `index.json` every few hours (daily is enough;
  data changes only on push). Use `If-None-Match`/ETag when your HTTP client supports it.
- On change, download the files, verify every sha256, then replace your local copy in **one transaction**.
  On any error keep the last good copy, the app must keep working when GitHub Pages is unreachable.
- Store the raw JSON (or the fields you need) in your own database and let the app read only from there.
- Pin to `api/v1/`, ignore unknown fields and unknown enum values, log them instead of failing.
- Read only. This database is never written by clients; corrections go through GitHub pull requests.

## Sync recipe

1. `GET index.json`. If `data_sha256` equals the last stored value, stop: nothing changed.
2. Otherwise fetch the files you use and check each body's sha256 against `files.<name>.sha256`.
   A mismatch means the files came from two different deploys, so retry later.
3. Key packets on `id` and species on `art`. Both are stable slugs (`^[a-z0-9-]+$`).

## Stability rules for v1

- Existing fields keep their name, type and meaning. New fields may be added at any time, so clients must ignore unknown fields.
- Enum values such as `soil.*`, `frost`, `clearing.*` and `timing.pre_cultivate` may gain new values. Treat an unknown value as "unknown", not as an error.
- `inventar.csv` keeps exactly the 46 columns in the order gewaechshaus expects (`services/inventory/csvfile.py`, `KNOWN_COLUMNS`).
- A breaking change gets a new folder (`api/v2/`), and v1 keeps being published until clients have moved.

## Data quality fields

- Packets: `sources["<field path>"]` is `tuete` (printed on the packet), `recherche` (backed by a source in `quellen`) or `schaetzung` (estimate).
- Species: the same values in `sources`. `review.status` is `platzhalter`, `entwurf` (AI-compiled draft, not yet checked by a person), `recherchiert` (researched, quotes checked) or `geprueft` (checked by a person).
- Placeholders (`review.status = "platzhalter"`, counted in `index.counts.platzhalter`): species that only appear as a companion of other species, with no packet and no research. They exist so that every `companions[].art` slug resolves. Only `taxon`, `synonyms`, `name_de`, `family`, `lifecycle`, `frost` and `companions` are filled; `location`, `soil`, `soil_note`, `ph`, `height_cm`, `spread_cm`, `area_m2`, `timing`, `days_to_harvest`, `climate_needs`, `pricking` and `clearing` are `null`, `harvest_windows` is `[]`, `packets` is `[]`. All `sources` are `schaetzung`. Skip them for planning data, and expect the record (same `art` slug) to be replaced by a researched one once a packet of that taxon exists.
- Schema v2.1 fields on researched species (may be absent or `null` on older or placeholder records): `germination` (`min_c`, `opt_c`, `max_c`, `days`, `light` — soil/substrate temperature), `light`, `temperature` (`growth_opt_c`, `heat_stress_c`, `heat_effect` — air temperature), `greenhouse_use` (`modes`, `note`). See `SCHEMA.md`.
- `aggregates` are computed from the species' packets. Ranges are `[lowest, highest]` across those packets, and spacings are the median.

## Calendar algorithm (compute dates for any climate)

The site computes all dates from two anchors per climate (`klima.json` preset, or the user's own dates):

- `date = anchor + weeks × 7 days`. Week ranges `[a, b]` are inclusive.
- `timing.indoor_sow_weeks`, `transplant_weeks`, `direct_sow_weeks` and `harvest_windows` with `anchor: "last_frost"` use `lastFrost`.
- `timing.autumn_sow_weeks` and `harvest_windows` with `anchor: "first_frost"` use `firstFrost`
  (week values above ~20 reach into the next spring).
- `timing.pre_cultivate = "no"`: ignore `indoor_sow_weeks`.
- Unheated greenhouse/polytunnel (estimate, 4 weeks): if `greenhouse_use.modes` contains `early_spring` or `summer_heat`,
  use `lastFrost − 28 days`. If it contains `autumn_winter` or `overwinter`, use `firstFrost + 28 days`, except for
  `first_frost` harvest windows starting at week ≥ 20 (spring harvest after winter), which keep `firstFrost`.
- Warnings: see "Climate model" in `SCHEMA.md` (`climate_needs.min_july_mean_c` vs `july_mean_c`,
  frost-free days vs `min_frost_free_days`, `winter_min_c`, heat under glass via `temperature.heat_stress_c`).

Example: `vicia-faba` in `fr-nordelsass` (`lastFrost` 05-07): `indoor_sow_weeks [-13, -10]` →
5 Feb – 26 Feb.

The packet's printed months (`tueten.json`) come from the packet's origin climate (often Italy) and are not used for calendars.

## Mapping hints for gewaechshaus (plants_species)

| gewaechshaus | samen-datenbank v1 |
|---|---|
| `name_latin` | `arten[].taxon` (`synonyms` for matching) |
| `name_de` | `arten[].name_de` |
| `family` | `arten[].family` |
| `spacing_cm`, `row_spacing_cm` | `aggregates.plant_spacing_cm`, `aggregates.row_spacing_cm` |
| `temp_min_c`, `temp_max_c` | `aggregates.temp_min_c[1]`, `aggregates.temp_max_c[0]` (the narrowest range all packets agree on) |
| `rh_min_pct`, `rh_max_pct` | `aggregates.rh_min_pct[1]`, `aggregates.rh_max_pct[0]` |
| `plants_companion` | `arten[].companions.good/bad[].art` (one-sided claims, check each entry's `source`; store both directions yourself if you need symmetry) |
| sowing/planting plan | `arten[].timing`, `harvest_windows`, `days_to_harvest` + a `klima.json` preset (see "Calendar algorithm") |
| space planning | `aggregates.plant_spacing_cm` × `row_spacing_cm`, else `arten[].area_m2`; `height_cm`, `spread_cm` |
| bed / container depth, watering | `arten[].root_depth_cm` (main root zone `[min, max]` cm, schema v2.2; absent or `null` until researched) |
| germination / climate control | `germination` (soil/substrate °C), `temperature.growth_opt_c` and `heat_stress_c` (air °C), `light` |
| greenhouse season | `greenhouse_use.modes` and `note` |

Check locally: `node scripts/gen-api.mjs` writes `public/api/v1/`, and `node scripts/test-api.mjs` checks the contract.
