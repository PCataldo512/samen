# Samen-Datenbank

Statische Webseite aus den Samentüten-Daten (`samen/ausgabe/*.json`), gehostet auf GitHub Pages.
Bei jedem Push auf `main` baut eine GitHub Action die Seite neu.

## Aufbau

```
data/      eine .json pro Tüte (oder samen_laufXX.jsonl), die alten .html werden NICHT gebraucht
static/    optional: Dateien, die 1:1 auf die Seite sollen (Google-Bestätigung, favicon)
fotos/     optional: die PXL_….jpg Fotos (auch "….RAW-01.COVER.jpg"), werden beim Bauen auf 1400 px verkleinert
build.py   erzeugt _site/ (Übersicht, Detailseiten, pflanzen.json, sitemap.xml)
.github/workflows/pages.yml   baut und veröffentlicht automatisch
```

## Einrichten (einmalig)

1. Auf GitHub ein neues Repo anlegen, z.B. `samen` (öffentlich, bei Free-Konto Pflicht für Pages).
2. Alle `*.json` aus `samen/ausgabe/` nach `data/` kopieren. `index.html` und die einzelnen `.html` weglassen.
3. Optional die Fotos nach `fotos/`.
4. Hochladen:
   ```
   git init -b main
   git add .
   git commit -m "Samen-Datenbank"
   git remote add origin git@github.com:DEINNAME/samen.git
   git push -u origin main
   ```
5. Im Repo: **Settings → Pages → Build and deployment → Source: "GitHub Actions"**.
6. Unter **Actions** läuft der Build (ca. 1 Minute). Danach ist die Seite unter
   `https://DEINNAME.github.io/samen/` erreichbar.

## Neue Tüten nachtragen

Neue `.json` in `data/` legen, committen, pushen. Fertig.

## Lokal testen

```
pip install pillow
python build.py
python -m http.server -d _site 8000   # dann http://localhost:8000
```

## Bei Google indexieren lassen

Die Seite liefert schon alles mit: eigene URL pro Tüte, Titel und Beschreibung pro Seite,
strukturierte Daten (JSON-LD) und `sitemap.xml`.

1. https://search.google.com/search-console → Property hinzufügen → "URL-Präfix" →
   `https://DEINNAME.github.io/samen/`
2. Bestätigen per HTML-Datei: die Datei von Google (`google….html`) in den Ordner `static/` legen
   (alles darin wird 1:1 auf die Seite kopiert) und pushen.
3. In der Search Console unter "Sitemaps" `sitemap.xml` eintragen.

Hinweis: Bei Projektseiten (`name.github.io/samen`) liest Google die `robots.txt` im Unterordner
nicht, deshalb ist die Sitemap-Meldung in der Search Console der wichtige Schritt.
Bis die Seiten in der Google-Suche auftauchen, dauert es meist einige Tage bis Wochen.

## Daten für andere Programme

`https://DEINNAME.github.io/samen/pflanzen.json` enthält alle Tüten in einer Datei,
`/daten/<id>.json` jede einzeln. Damit kann z.B. Home Assistant, ein Skript oder die Ollama-KB direkt darauf zugreifen.
