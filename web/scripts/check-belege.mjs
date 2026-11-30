#!/usr/bin/env node
// Re-fetches every belege URL of the given arten and checks that each quote appears on the page.
// Usage: node scripts/check-belege.mjs <art> [<art> ...] [--json]
// Output per quote: ok | missing (page loaded, quote not found) | unreadable (fetch/parse failed).
// Network access required. PDFs need `pdftotext` (poppler-utils). Not part of the build.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ARTEN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'arten')
const args = process.argv.slice(2)
const asJson = args.includes('--json')
const slugs = args.filter((a) => !a.startsWith('--'))
if (!slugs.length) {
  console.error('usage: check-belege.mjs <art> [...] [--json]')
  process.exit(2)
}

const cache = new Map()
const norm = (s) =>
  s
    .normalize('NFKC')
    .replace(/­/g, '')
    .replace(/[‘’‚‛′`´]/g, "'")
    .replace(/[“”„‟″«»]/g, '"')
    .replace(/[‐-―−]/g, '-')
    .replace(/(\w)-\s+(\w)/g, '$1$2') // hyphenation across line breaks (PDF)
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .trim()

const decodeEntities = (s) =>
  s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ({ auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç', deg: '°', ndash: '-', mdash: '-' })[n] ?? m)

async function pageText(url) {
  if (cache.has(url)) return cache.get(url)
  let result
  try {
    const res = await fetch(url, {
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; seed-db-citation-check)', accept: 'text/html,application/pdf,*/*' },
      redirect: 'follow',
      signal: AbortSignal.timeout(30_000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const type = res.headers.get('content-type') ?? ''
    const buf = Buffer.from(await res.arrayBuffer())
    if (type.includes('pdf') || buf.subarray(0, 4).toString() === '%PDF') {
      const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'belege-')), 'doc.pdf')
      fs.writeFileSync(tmp, buf)
      result = { text: norm(execFileSync('pdftotext', ['-q', tmp, '-'], { maxBuffer: 64 << 20 }).toString()) }
    } else {
      const html = buf.toString('utf8')
      const text = html
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
      result = { text: norm(decodeEntities(text)) }
    }
    if (result.text.length < 200) result = { error: 'page text too short (JS-rendered or blocked?)' }
  } catch (e) {
    result = { error: e.message }
  }
  cache.set(url, result)
  return result
}

// Exact normalised match, else: all quote words (len>=3) appear in order within a window.
function found(text, quote) {
  const q = norm(quote)
  if (text.includes(q)) return true
  const words = q.split(/[^\p{L}\p{N}.,%°-]+/u).filter((w) => w.length >= 3)
  if (words.length < 4) return false
  let pos = text.indexOf(words[0])
  while (pos !== -1) {
    let p = pos
    let ok = true
    for (const w of words.slice(1)) {
      const n = text.indexOf(w, p)
      if (n === -1 || n - pos > q.length * 2) {
        ok = false
        break
      }
      p = n + w.length
    }
    if (ok) return true
    pos = text.indexOf(words[0], pos + 1)
  }
  return false
}

const report = []
for (const slug of slugs) {
  const rec = JSON.parse(fs.readFileSync(path.join(ARTEN, `${slug}.json`), 'utf8'))
  for (const [field, list] of Object.entries(rec.belege ?? {})) {
    for (const b of list) {
      const page = await pageText(b.url)
      const status = page.error ? 'unreadable' : found(page.text, b.quote) ? 'ok' : 'missing'
      report.push({ art: slug, field, url: b.url, status, ...(page.error ? { error: page.error } : {}), quote: b.quote.slice(0, 80) })
    }
  }
}
if (asJson) console.log(JSON.stringify(report, null, 1))
else {
  for (const r of report) console.log(`${r.status.padEnd(10)} ${r.art} ${r.field} ${r.url}${r.error ? ` (${r.error})` : ''}`)
  const c = report.reduce((a, r) => ((a[r.status] = (a[r.status] ?? 0) + 1), a), {})
  console.log(`\n${report.length} quotes: ${JSON.stringify(c)}`)
}
process.exit(report.some((r) => r.status === 'missing') ? 1 : 0)
