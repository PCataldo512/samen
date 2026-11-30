# Human reviews

One file per species: `data/reviews/<art>.json`, where `<art>` is the species slug (the file name of
`data/arten/<art>.json`). A review file records that a person checked a species record. It never
changes the species file itself.

```json
{
  "art": "solanum-lycopersicum",
  "status": "geprueft",
  "checked_by": "mensch",
  "checked_on": "2026-11-30",
  "note": "Free text (German), optional.",
  "fields": ["timing", "soil"]
}
```

- `art`: must equal the file name without `.json` and an existing `data/arten/<art>.json`.
- `status`: `geprueft` (the only allowed value).
- `checked_by`: `mensch` (the only allowed value; AI checks live in `review` of the species file).
- `checked_on`: date `YYYY-MM-DD`.
- `note`: optional text, shown on the species page.
- `fields`: optional list of the checked field groups. If omitted, the whole record counts as checked.
  Allowed values: `timing` (Zeitplan, incl. harvest windows), `soil` (Boden, pH), `size` (Größe & Platz),
  `climate` (Klimaansprüche, frost, location), `companions` (Nachbarn), `clearing` (Abräumen & Kompost),
  `pricking` (Pikieren).

## How it is used

At build time (`web/lib/data.ts`, `web/scripts/gen-public.mjs`, `web/scripts/gen-api.mjs`) the review is
merged into `review` of the species record: `status`, `checked_by`, `checked_on` and `fields` are
overwritten, `note` is replaced if non-empty. The merged `review` therefore appears on the species page,
in `public/arten*.json` and in the API (`api/v1/arten.json`). `web/scripts/validate-reviews.mjs`
(run in `prebuild` and in CI) fails the build for an unknown species, a bad status, date or field name.

Create or edit a file via the "Selbst prüfen" panel on a species page; it opens GitHub with the file
pre-filled. To revoke a review, delete the file.
