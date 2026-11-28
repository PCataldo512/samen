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
