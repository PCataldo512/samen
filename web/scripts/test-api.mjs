#!/usr/bin/env node
// Contract checks for public/api/v1 (run after gen-api.mjs). Exit 1 on failure.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'api', 'v1')
const fail = []
const check = (cond, msg) => cond || fail.push(msg)
const read = (f) => fs.readFileSync(path.join(DIR, f))

const index = JSON.parse(read('index.json'))
check(index.version === 1, 'index.version must be 1')
for (const [name, meta] of Object.entries(index.files)) {
  const body = read(name)
  check(crypto.createHash('sha256').update(body).digest('hex') === meta.sha256, `${name}: sha256 mismatch`)
  check(body.length === meta.bytes, `${name}: byte count mismatch`)
}

const arten = JSON.parse(read('arten.json'))
const tueten = JSON.parse(read('tueten.json'))
check(arten.length === index.counts.arten && tueten.length === index.counts.tueten, 'counts mismatch')
const slugs = new Set(arten.map((a) => a.art))
for (const t of tueten) {
  check(/^[a-z0-9-]+$/.test(t.id), `bad packet id ${t.id}`)
  check(slugs.has(t.art), `packet ${t.id}: art ${t.art} missing in arten.json`)
}
const isPlaceholder = (a) => a.review?.status === 'platzhalter'
check(arten.filter(isPlaceholder).length === index.counts.platzhalter, 'counts.platzhalter mismatch')
for (const a of arten) {
  if (isPlaceholder(a)) {
    // Placeholders keep a record so companion slugs resolve; they never have packets (else they should have been replaced).
    check(Array.isArray(a.packets) && a.packets.length === 0, `art ${a.art}: placeholder with packets, research and overwrite it`)
    check(Object.values(a.sources ?? {}).every((v) => v === 'schaetzung'), `art ${a.art}: placeholder with non-schaetzung source`)
  } else check(Array.isArray(a.packets) && a.packets.length > 0, `art ${a.art}: no packets`)
  check(a.aggregates && 'temp_min_c' in a.aggregates, `art ${a.art}: aggregates missing`)
}

const klima = JSON.parse(read('klima.json'))
check(klima.presets.length === index.counts.klima, 'counts.klima mismatch')
for (const k of klima.presets) {
  check(/^[a-z0-9-]+$/.test(k.id), `klima: bad id ${k.id}`)
  for (const f of ['lastFrost', 'firstFrost']) check(/^\d\d-\d\d$/.test(k[f]), `klima ${k.id}: ${f} not MM-DD`)
}

const csv = read('inventar.csv').toString('utf8')
check(csv.startsWith('﻿'), 'inventar.csv: BOM missing')
const header = csv.slice(1).split('\r\n')[0].split(';')
check(header.length === 46, `inventar.csv: ${header.length} columns, expected 46`)
check(header[0] === 'id' && header[45] === 'notes', 'inventar.csv: column order changed')
check(!/[​-‏⁠­]/.test(csv), 'inventar.csv: invisible characters')
check(Buffer.byteLength(csv) < 1_048_576, 'inventar.csv: larger than the 1 MiB import limit of gewaechshaus')

if (fail.length) {
  for (const f of fail) console.log('FAIL', f)
  process.exit(1)
}
console.log(`api/v1 contract ok (${tueten.length} tueten, ${arten.length} arten, ${index.counts.platzhalter} Platzhalter)`)
