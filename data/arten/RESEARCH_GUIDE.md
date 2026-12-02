# Research guide for species records (schema v2)

Goal: every value in `data/arten/<art>.json` is either backed by a source you actually opened, or
honestly marked as an estimate. Read `SCHEMA.md` first.

## Procedure per species

1. Read the current `data/arten/<art>.json` (a draft) and the packets listed in `LISTE.txt`
   (`data/<packet-id>.json`, read-only). Packet sources (`quellen`, `urls`) are good leads, but
   you must open them yourself before you cite them.
2. Research with **WebSearch** and **WebFetch**. Preferred sources, in this order:
   university and extension services (e.g. Illinois, Minnesota, Cornell, NC State, UC IPM,
   Penn State), LWG Bayern, LfL, Landwirtschaftskammern, Bayerische Gartenakademie,
   BZfE / aid, RHS, Agroscope, FiBL, GeoSphere/AGES, INRAE, seed company cultivation guides
   (Sperli, Kiepenkerl, Bingenheimer, Dreschflegel, Vilmorin). Avoid content farms and SEO blogs
   unless nothing else exists.
3. For each field you mark `"recherche"` in `sources`, add to `belege[field]` at least one
   **verbatim** quote (20-300 characters, copied exactly from the fetched page text, in the
   original language) plus its URL, and list the URL in `quellen[field]`. No quote means
   `"schaetzung"`.
4. Fields to cover (each gets an entry in `sources`): lifecycle, frost, location, soil, ph,
   height_cm, spread_cm, area_m2, timing, harvest_windows, days_to_harvest, climate_needs,
   pricking, companions, clearing.
5. **Companions:** run at least one search per species (German and English, e.g.
   "<Art> Mischkultur gute Nachbarn", "<species> companion planting research"). Give every
   companion entry its own `source`: `recherche` (with `quelle` URL and a quote in
   `belege.companions`) when a source states the relation, otherwise `volkswissen` (common
   gardening lore, `quelle: null`). Mischkultur tables (e.g. BUND, Bioland, Landwirtschaftskammer)
   count as sources.
6. **Timing** is in weeks relative to the climate anchors in `SCHEMA.md` ("Climate model"):
   `last_frost` is the *safe* last frost (Nordelsass reference: 7 May), and `first_frost` is the
   mean first autumn frost (Nordelsass: 31 Oct). Sources usually say "plant out 1-2 weeks after the
   last frost" or "sow 6-8 weeks before the last frost": convert carefully, because "average last
   frost" in a source is about 2-4 weeks before our safe anchor (Nordelsass: mean 8 Apr, safe 7 May).
7. **harvest_windows**: windows relative to the anchors, derived from the timing plus
   days_to_harvest and the harvest duration. Overwintering crops (Feldsalat, winter spinach,
   autumn-sown broad beans) use `first_frost` with weeks > 20 for spring harvests.
8. **climate_needs**: `heat`, `min_july_mean_c` (heat lovers: below which outdoor cultivation is
   unreliable, so a greenhouse is recommended; null for cool-season crops),
   `min_frost_free_days`, `winter_min_c` (perennials and overwintered sowings only). Back them
   with sources where possible (e.g. "melons need 90-100 frost-free days", "requires warm
   temperatures of ..."), otherwise mark them `schaetzung`.
9. Keep German free text concise and practical. Packets are never edited.
10. Set `review` to `{ "status": "entwurf", "note": "Recherchiert, Gegenprüfung ausstehend",
    "checked_by": "ki", "checked_on": "<today>" }`. The checker sets `recherchiert`.

## Lessons from the pilot (tomato)

- WebFetch returns a model paraphrase, **not** the page text, so never copy quotes from it. Get the
  verbatim text with `curl -sL <url>` (strip tags, e.g. with python's html.parser) or
  `curl -sL <url> -o x.pdf && pdftotext x.pdf -`, and copy quotes from that. Then run
  check-belege.
- PDF tables (e.g. BUND Mischkultur) interleave columns: quote short fragments from a single column.
  Watch out for soft hyphens.
- Many German shop and garden sites are JS-rendered or truncated (hornbach, some Sachsen PDFs),
  so prefer static pages. gartenjournal.net quotes often fail.
- **Derived fields** (`harvest_windows`, `climate_needs`, usually `spread_cm` and `height_cm`)
  default to `schaetzung` unless a source states the number. A typical case is a source that says
  "melons need 80-90 frost-free days": quote it and mark `climate_needs` as `recherche`.
- **Soil ratings:** when a source supports only part of them (e.g. "loamy, humus-rich"), you may
  still mark `soil` as `recherche`. State in `soil_note` which ratings are inferred
  ("Sand/Ton abgeleitet").
- **Anchor conversion, worked example.** The source says "sow indoors 6-8 weeks before the average
  last frost". Our `last_frost` is about 2 weeks after the average last frost, so the source's
  -8..-6 weeks become -10..-8 relative to `last_frost`. "Transplant 1-2 weeks after the last frost
  date" (= the average last frost) means about -1..0 relative to our safe anchor. If a source
  already uses a safe date (Eisheilige, "nach den Eisheiligen", "when all danger of frost has
  passed"), use 0.. directly. Cross-check: the tomato example gives indoor sowing in
  March/April and planting out mid-May to early June in Nordelsass.
- If `data/arten/<art>.json` is a placeholder (`review.status` = `platzhalter`, see SCHEMA.md), overwrite
  it in place with the researched record (same slug). Keep the placeholder's companion entries only where you can
  confirm them; their `why` texts were mirrored from other species files.
- Companion slugs that are not in `LISTE.txt`: use a plausible genus-species slug
  (`solanum-tuberosum`). Validator warnings about them are fine.

## Sweep v2.1: germination, light, temperature, greenhouse_use

Add the four fields from `SCHEMA.md` to an existing, already researched record. Do not change other fields,
except `timing.min_soil_temp_c` when it contradicts a good germination source (say so in your report).

- **germination**: seed company cultivation guides and seed testing sources are good here (Bingenheimer,
  Dreschflegel, Kiepenkerl, Sperli, Rühlemann's, Johnny's Seeds "Days to emergence / soil temperature" tables,
  university extension tables such as "soil temperature conditions for vegetable seed germination", e.g. UC / Harrington
  data reproduced by Oregon State, Penn State, Cornell). `days` = days to emergence at optimum temperature.
  `light`: Lichtkeimer/Dunkelkeimer as stated by a source; `neutral` only when a source says so or the crop is
  clearly covered normally (then `schaetzung` is fine).
- **light**: "volle Sonne", "sonnig bis halbschattig", "full sun", "tolerates partial shade".
- **temperature**: optimum growing temperature and the heat limit with its effect (bolting, flower drop, poor
  pollination, bitterness, tipburn). Cool-season crops almost always have a heat limit; for heat lovers give the
  limit above which fruit set fails (e.g. tomato pollen above ~32-35 °C) or null.
- **greenhouse_use**: which modes make sense in an unheated greenhouse/polytunnel in Central Europe, and the
  practical note (summer heat under glass, pollinators need open vents, space occupied for months). Sources on
  winter/autumn cultivation under glass or in tunnels (e.g. Bayerische Gartenakademie, LWG, Landwirtschaftskammer,
  RHS, university high-tunnel guides) are the best evidence. Mostly `schaetzung` is acceptable here if the note is
  derived from the temperature data, but say so.
- Add `sources`, `quellen`, `belege` entries for each of the four keys, verbatim quotes as before, then run the
  self-check. Leave `review.status` as `recherchiert`, update `updated` and add to `review.note` "v2.1 ergänzt (Keimung,
  Licht, Temperatur, Gewächshaus), Gegenprüfung ausstehend".

## Sweep v2.2: root_depth_cm

`root_depth_cm` = `[min, max]` of the **main root zone** in open garden soil (most of the roots, where water is taken
up), not the deepest single root. Good sources: university extension tables of vegetable rooting depth
(shallow/medium/deep with inch or cm ranges, e.g. UC ANR, Oregon State, Colorado State, Texas A&M, Utah State),
irrigation guides (FAO-56 Table 22 "maximum root depth" is a *maximum*: use only together with a main-zone source,
or as `schaetzung`), German Gartenakademie/LWG/Landwirtschaftskammer pages ("Flachwurzler", "Tiefwurzler", "Wurzeltiefe").
Convert inches with 1 in = 2.54 cm and round to 5 cm. **Reference scale** (used for all current records): UC ANR "Vegetable Characteristics"
(https://oc4h.ucanr.edu/sites/default/files/2017-01/142583.pdf): shallow 12-18" = `[30, 45]`, moderately deep 18-24" =
`[45, 60]`, deep >24" = `[60, 90]`. Prefer it whenever the crop is listed, so all values share one definition.
Do not use "effective root zone" tables (top 50 % of roots, e.g. UNL G2189): they measure something smaller. A class-only source ("shallow-rooted") supports a value only
together with the same source's range for that class. Otherwise `schaetzung`. Add `sources`/`quellen`/`belege`
for `root_depth_cm`, update `updated`, append " v2.2 ergänzt (Wurzeltiefe)." to `review.note`.

## Self-check before reporting

```
cd /home/pc/Code/samen-datenbank/web
node scripts/validate-arten.mjs --strict <art> [...]     # must be 0 errors
node scripts/check-belege.mjs <art> [...]                # every quote "ok"
```

`missing` means your quote is not verbatim on the page: fix the quote or drop the claim to
`schaetzung`. For `unreadable` (PDF without text, JS-rendered page, blocked), prefer another source;
otherwise leave it for the checker and name it in your report.

Use your own scratch directory for temporary files. Never write into `/tmp` paths shared with
others, never run `next build`, and never commit.
