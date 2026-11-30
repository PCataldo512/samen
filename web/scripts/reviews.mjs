// Human review files: data/reviews/<art>.json (format: data/reviews/README.md).
// Shared by lib/data.ts (site), gen-public.mjs, gen-api.mjs and validate-reviews.mjs.
import fs from 'node:fs'
import path from 'node:path'

export const REVIEW_FIELDS = ['timing', 'soil', 'size', 'climate', 'companions', 'clearing', 'pricking']
const STATUS = ['geprueft']
const CHECKED_BY = ['mensch']
const DATE = /^\d{4}-\d{2}-\d{2}$/

export function validDate(s) {
  if (typeof s !== 'string' || !DATE.test(s)) return false
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}

/** Returns error strings for one parsed review file (file = basename without .json). */
export function checkReview(file, r, knownArten) {
  const errs = []
  if (!r || typeof r !== 'object' || Array.isArray(r)) return [`${file}: kein JSON-Objekt`]
  if (r.art !== file) errs.push(`${file}: "art" (${JSON.stringify(r.art)}) muss dem Dateinamen entsprechen`)
  if (knownArten && !knownArten.has(file)) errs.push(`${file}: unbekannte Art (data/arten/${file}.json existiert nicht)`)
  if (!STATUS.includes(r.status)) errs.push(`${file}: status ${JSON.stringify(r.status)} (erlaubt: ${STATUS.join(', ')})`)
  if (!CHECKED_BY.includes(r.checked_by)) errs.push(`${file}: checked_by ${JSON.stringify(r.checked_by)} (erlaubt: ${CHECKED_BY.join(', ')})`)
  if (!validDate(r.checked_on)) errs.push(`${file}: checked_on ${JSON.stringify(r.checked_on)} (erwartet YYYY-MM-DD)`)
  if (r.note !== undefined && typeof r.note !== 'string') errs.push(`${file}: note muss Text sein`)
  if (r.fields !== undefined) {
    if (!Array.isArray(r.fields)) errs.push(`${file}: fields muss eine Liste sein`)
    else for (const f of r.fields) if (!REVIEW_FIELDS.includes(f)) errs.push(`${file}: unbekanntes Feld ${JSON.stringify(f)} in fields (erlaubt: ${REVIEW_FIELDS.join(', ')})`)
  }
  return errs
}

/** Loads all review files. Returns { reviews: Map<slug, review>, errors: string[] }. Invalid files are reported and skipped. */
export function loadReviews(dataDir, knownArten) {
  const dir = path.join(dataDir, 'reviews')
  const reviews = new Map()
  const errors = []
  if (!fs.existsSync(dir)) return { reviews, errors }
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const slug = f.slice(0, -5)
    let r
    try { r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) } catch (e) { errors.push(`${slug}: kein gültiges JSON (${e.message})`); continue }
    const errs = checkReview(slug, r, knownArten)
    if (errs.length) errors.push(...errs)
    else reviews.set(slug, r)
  }
  return { reviews, errors }
}

/** Species record with the human review merged into art.review (human review wins). */
export function mergeReview(art, review) {
  if (!review) return art
  const base = art.review ?? {}
  const merged = { ...base, status: review.status, checked_by: review.checked_by, checked_on: review.checked_on }
  if (review.note) merged.note = review.note
  if (review.fields?.length) merged.fields = review.fields
  return { ...art, review: merged }
}
