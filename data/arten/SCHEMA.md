# Species records (`data/arten/<art>.json`)

One file per taxon (species / cultivar group). Every packet in `data/<id>.json` points at
its taxon via the field `"art": "<art>"`. Variety- or packet-specific data stays in the packet;
knowledge that holds for the whole taxon lives here. Keys are English and enum values are
machine-readable, so the file can be served as-is to other apps (project00).

```jsonc
{
  "art": "solanum-lycopersicum",          // slug = file name, ^[a-z0-9-]+$
  "taxon": "Solanum lycopersicum",         // canonical accepted name
  "synonyms": ["Lycopersicon lycopersicum"],
  "name_de": "Tomate",
  "family": "Solanaceae",
  "lifecycle": "annual",                   // annual | biennial | perennial
  "frost": "tender",                       // tender (<0 °C dies) | half_hardy (to ~-3 °C) | hardy (< -5 °C)

  // Where it can be grown. indoor_only = only on a windowsill/indoors, NOT greenhouse.
  "location": { "outdoor": true, "greenhouse": true, "container": true, "indoor_only": false },

  // Soil suitability: good | ok | poor
  "soil": { "sand": "ok", "loam": "good", "clay": "ok", "humus": "good" },
  "soil_note": "Short German text: why, what to amend",
  "ph": [6.0, 6.8],

  // Final plant size and space need
  "height_cm": [100, 200],
  "spread_cm": [50, 70],
  "area_m2": 0.5,                           // space per plant incl. path share, m²

  // Timing relative to the LAST SPRING FROST date of the user's climate (weeks, negative = before).
  // Used to compute calendars for any climate profile. null = not applicable.
  "timing": {
    "pre_cultivate": "required",           // required | optional | no
    "indoor_sow_weeks": [-10, -6],         // start indoors this many weeks relative to last frost
    "transplant_weeks": [0, 3],            // plant out window relative to last frost
    "direct_sow_weeks": null,              // outdoor sowing window (spring) relative to last frost
    "autumn_sow_weeks": null,              // late-summer/autumn sowing window relative to FIRST AUTUMN FROST
                                           // (e.g. [-10,-4] Feldsalat; overwintering crops can be > 0), or null
    "weeks_to_transplant": [6, 8],         // age of seedling at transplant
    "min_soil_temp_c": 12                  // soil temperature needed for planting out/direct sowing
  },

  "pricking": {                            // Pikieren
    "needed": true,
    "when": "German text: stage (e.g. when first true leaves show, ~2-3 weeks after sowing)",
    "how": "German text: technique, pot size, planting deeper, etc."
  },

  "companions": {
    "good": [{ "art": "ocimum-basilicum", "name": "Basilikum", "why": "German text" }],
    "bad":  [{ "art": "solanum-tuberosum", "name": "Kartoffel", "why": "German text" }]
    // "art" is the slug when it exists in data/arten, otherwise a best-guess slug; "name" always German
  },

  "clearing": {                            // Abräumen
    "method": "pull",                      // pull | cut_at_ground | leave_roots | perennial_cutback | harvest_whole
    "note": "German text: how to clear the bed at season end",
    "compost": "yes",                      // yes | chopped (yes, but shred first) | no
    "compost_diseased": "no",              // yes | hot_only (only hot composting >60 °C) | no
    "compost_note": "German text, e.g. Kraut- und Braunfäule nicht kompostieren"
  },

  // Where each field came from, same vocabulary as packets: recherche | schaetzung
  "sources": { "soil": "recherche", "timing": "recherche", "companions": "schaetzung" },
  "quellen": { "soil": ["https://..."], "timing": ["https://..."] },
  "updated": "2026-11-29",
  // entwurf = AI-compiled draft, not yet checked by a person; geprueft = reviewed
  "review": { "status": "entwurf", "note": "German text" }
}
```

## Climate model (used by the website calendars)

A climate profile has two dates: `last_frost` (last spring frost) and `first_frost` (first autumn frost).
Reference profile = **Nordelsass 7b**: last frost 15 May (Eisheilige), first frost 20 Oct.
Users can enter their own two dates; further presets are added only with a cited source.

- Indoor sowing / transplant / direct sowing = `last_frost + timing.*_weeks`.
- Autumn sowing = `first_frost + timing.autumn_sow_weeks`.
- Harvest = the packet's `harvest_months`, shifted by the difference between the user's `last_frost` and the
  reference `last_frost` (rounded to whole months). Packet months are treated as reference-climate months.
- If an art has no `timing`, the packet months are shifted the same way.

## Size

Space per plant on the site = packet `row_spacing_cm × plant_spacing_cm` when both are set,
otherwise `area_m2` from the art record. Height/spread here are typical values for the taxon.

## Dedup

Catalog groups packets by `art`; inside an art, packets with the same normalised `seed.variety`
form one variety ("2 Tüten").
