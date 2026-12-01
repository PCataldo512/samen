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
| `SCHEMA.md` | Species schema and climate model |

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

## Mapping hints for gewaechshaus (plants_species)

| gewaechshaus | samen-datenbank v1 |
|---|---|
| `name_latin` | `arten[].taxon` (`synonyms` for matching) |
| `name_de` | `arten[].name_de` |
| `family` | `arten[].family` |
| `spacing_cm`, `row_spacing_cm` | `aggregates.plant_spacing_cm`, `aggregates.row_spacing_cm` |
| `temp_min_c`, `temp_max_c` | `aggregates.temp_min_c[1]`, `aggregates.temp_max_c[0]` (the narrowest range all packets agree on) |
| `rh_min_pct`, `rh_max_pct` | `aggregates.rh_min_pct[1]`, `aggregates.rh_max_pct[0]` |
| `plants_companion` | `arten[].companions.good/bad[].art` (one-sided claims; mostly `schaetzung`) |

Check locally: `node scripts/gen-api.mjs` writes `public/api/v1/`, and `node scripts/test-api.mjs` checks the contract.
