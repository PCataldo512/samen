#!/usr/bin/env node
// Validates data/reviews/*.json (unknown art slug, bad status/date/fields). Exit 1 on errors.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadReviews } from './reviews.mjs'

const DATA = process.env.SEED_DATA_DIR ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data')
const artenDir = path.join(DATA, 'arten')
const known = new Set(fs.existsSync(artenDir) ? fs.readdirSync(artenDir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : [])
const { reviews, errors } = loadReviews(DATA, known)
if (errors.length) {
  console.error(`validate-reviews: ${errors.length} Fehler`)
  for (const e of errors) console.error(`  ${e}`)
  process.exit(1)
}
console.log(`validate-reviews: ${reviews.size} Prüfdateien ok`)
