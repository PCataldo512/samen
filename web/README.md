# Samen-Datenbank (Web)

Statische Next.js-Seite (`output: 'export'`) für GitHub Pages. Die Daten liegen als JSON im Repo (`../data/<id>.json`).

## Entwicklung

    npm install
    npm run dev      # http://localhost:3000
    npm run build    # erzeugt out/ (führt vorher scripts/gen-public.mjs aus)

## Datenfluss

`../data/*.json` (+ `*.jsonl`, Einzeldateien gewinnen) -> Seiten werden beim Build gerendert.
`scripts/gen-public.mjs` schreibt `public/pflanzen.json`, `public/daten/<id>.json`, `sitemap.xml`, `robots.txt`,
`.nojekyll` und kopiert `../static/*` (z. B. Google-Verifizierungsdateien) nach `public/`. Diese Dateien sind gitignoriert.

## Arten-Ebene

Jede Tüte (`data/<id>.json`) verweist per Feld `art` auf eine Art (Taxon-Slug). Artenwissen liegt in
`../data/arten/<art>.json` (Schema: `../data/arten/SCHEMA.md`); sortenspezifische Angaben bleiben in der Tüte.
Das Formular (`/neu`, `/bearbeiten`) hat dafür das Pflichtfeld „Art“: Auswahl aus `arten.json`, Vorschlag anhand
des wissenschaftlichen Namens (Taxon + Synonyme), Hinweis auf Tüten gleicher Art und Warnung bei gleicher Sorte.
Neue Arten per „Neue Art …“ (Slug aus dem Namen); die Artendatei selbst wird separat angelegt (dev-API: `POST /api/arten`).

## JSON-Endpunkte (für externe Apps)

- `/pflanzen.json` – alle Tüten (Array, inkl. `art`)
- `/daten/<id>.json` – eine Tüte
- `/arten.json` – alle Arten (Array)
- `/arten/<art>.json` – eine Art; `/arten/SCHEMA.md` – Schema
- `/api/index.json` – Manifest: `{ version, generated, endpoints, counts, schema }`; Pfade in `endpoints` relativ zur Basis-URL, `{id}`/`{art}` ersetzen.

Alle werden von `scripts/gen-public.mjs` erzeugt und sind gitignoriert.

## Neue Samen hinzufügen

- Formular unter `/neu` ausfüllen und die erzeugte JSON-Datei per Pull Request als `data/<id>.json` einreichen.
- Lokal (`npm run dev`): das Formular schreibt direkt nach `data/` (dev-API); danach committen.

## Umgebungsvariablen

- `NEXT_PUBLIC_BASE_PATH` – Unterpfad bei GitHub Pages (z. B. `/samen`), leer lokal.
- `NEXT_PUBLIC_SITE_URL` – volle Basis-URL inkl. Unterpfad; für Sitemap, robots.txt, Metadaten.
- `NEXT_PUBLIC_GITHUB_REPO` – `owner/repo`, für den Link im Footer.
- `SEED_DATA_DIR`, `SEED_PHOTO_DIR` – abweichende Daten-/Fotoordner.

## URL-Verträge der alten Seite

`/pflanzen.json`, `/daten/<id>.json`, `/pflanze/<id>.html`, `/sitemap.xml`, `/robots.txt` bleiben erhalten.
