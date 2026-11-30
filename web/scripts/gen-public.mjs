// Erzeugt generierte Dateien in public/ aus ../data (laeuft vor `next build`).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadReviews, mergeReview } from './reviews.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const WEB = path.resolve(here, '..')
const DATA = process.env.SEED_DATA_DIR ?? path.resolve(WEB, '..', 'data')
const STATIC = path.resolve(WEB, '..', 'static')
const PUB = path.join(WEB, 'public')
const SKIP = new Set(['status_recherche.json'])
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? '').replace(/\/+$/, '')

// Laden: jsonl zuerst, Einzeldateien gewinnen (wie build.py)
const recs = new Map()
for (const f of fs.readdirSync(DATA).filter((x) => x.endsWith('.jsonl')).sort()) {
  for (const line of fs.readFileSync(path.join(DATA, f), 'utf8').split('\n')) {
    if (line.trim()) {
      const d = JSON.parse(line)
      recs.set(d.id, d)
    }
  }
}
for (const f of fs.readdirSync(DATA).filter((x) => x.endsWith('.json') && !SKIP.has(x)).sort()) {
  const d = JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'))
  recs.set(d.id || path.basename(f, '.json'), d)
}
const all = [...recs.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))

fs.mkdirSync(path.join(PUB, 'daten'), { recursive: true })
for (const f of fs.readdirSync(path.join(PUB, 'daten'))) fs.rmSync(path.join(PUB, 'daten', f))
for (const d of all) if (typeof d.art !== 'string') d.art = ''
for (const d of all) fs.writeFileSync(path.join(PUB, 'daten', `${d.id}.json`), JSON.stringify(d, null, 1) + '\n')
fs.writeFileSync(path.join(PUB, 'pflanzen.json'), JSON.stringify(all))

// Arten (data/arten/*.json; SCHEMA.md u. a. Nicht-JSON-Dateien werden uebersprungen)
const ARTEN_DIR = path.join(DATA, 'arten')
const arten = []
if (fs.existsSync(ARTEN_DIR)) {
  const files = fs.readdirSync(ARTEN_DIR).filter((x) => x.endsWith('.json')).sort()
  // human reviews (data/reviews/<art>.json) are merged into review; validate-reviews.mjs enforces validity
  const { reviews, errors } = loadReviews(DATA, new Set(files.map((x) => x.slice(0, -5))))
  for (const e of errors) console.warn(`gen-public: Prüfdatei ignoriert: ${e}`)
  for (const f of files) {
    const d = JSON.parse(fs.readFileSync(path.join(ARTEN_DIR, f), 'utf8'))
    const slug = path.basename(f, '.json')
    arten.push(mergeReview({ ...d, art: d.art || slug }, reviews.get(slug)))
  }
}
fs.mkdirSync(path.join(PUB, 'arten'), { recursive: true })
for (const f of fs.readdirSync(path.join(PUB, 'arten'))) fs.rmSync(path.join(PUB, 'arten', f), { recursive: true, force: true })
for (const a of arten) fs.writeFileSync(path.join(PUB, 'arten', `${a.art}.json`), JSON.stringify(a, null, 1) + '\n')
fs.writeFileSync(path.join(PUB, 'arten.json'), JSON.stringify(arten))
const schemaSrc = path.join(ARTEN_DIR, 'SCHEMA.md')
if (fs.existsSync(schemaSrc)) fs.copyFileSync(schemaSrc, path.join(PUB, 'arten', 'SCHEMA.md'))

// Manifest fuer externe Apps
fs.mkdirSync(path.join(PUB, 'api'), { recursive: true })
fs.writeFileSync(
  path.join(PUB, 'api', 'index.json'),
  JSON.stringify({
    version: 1,
    generated: new Date().toISOString(),
    endpoints: { pflanzen: 'pflanzen.json', pflanze: 'daten/{id}.json', arten: 'arten.json', art: 'arten/{art}.json' },
    counts: { pflanzen: all.length, arten: arten.length },
    schema: 'arten/SCHEMA.md',
  }, null, 1) + '\n',
)

// SITE_URL (configure-pages base_url) enthaelt bereits den Unterpfad
const robots = ['User-agent: *', 'Allow: /']
if (SITE_URL) {
  const urls = ['/', '/kalender', '/neu', '/pruefen', ...all.map((d) => `/pflanze/${d.id}.html`)].map((p) => `${SITE_URL}${p === '/' ? '/' : p}`)
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  fs.writeFileSync(
    path.join(PUB, 'sitemap.xml'),
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      urls.map((u) => `<url><loc>${esc(u)}</loc></url>`).join('') +
      '</urlset>\n',
  )
  robots.push(`Sitemap: ${SITE_URL}/sitemap.xml`)
} else {
  fs.rmSync(path.join(PUB, 'sitemap.xml'), { force: true })
}
fs.writeFileSync(path.join(PUB, 'robots.txt'), robots.join('\n') + '\n')
fs.writeFileSync(path.join(PUB, '.nojekyll'), '')

// static/* verbatim kopieren
let copied = 0
if (fs.existsSync(STATIC)) {
  for (const f of fs.readdirSync(STATIC)) {
    fs.cpSync(path.join(STATIC, f), path.join(PUB, f), { recursive: true })
    copied++
  }
}
console.log(`gen-public: ${all.length} Samen, ${arten.length} Arten, ${copied} statische Dateien${SITE_URL ? ', sitemap.xml' : ''}`)
