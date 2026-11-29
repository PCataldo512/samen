/** Client-safe copy of slugify from lib/data.ts. */
export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export const ID_RE = /^[a-z0-9-]+$/

/** Suggest an id from display name and brand (parenthesised parts dropped, last "/" segment of the brand). */
export function suggestId(displayPid: string, brand: string): string {
  const name = displayPid.replace(/\([^)]*\)/g, ' ')
  const b = brand.split('(')[0].split('/').pop() ?? ''
  return slugify(`${name} ${b}`)
}

export const ART_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/

const strip = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

/** Normalise a scientific name: drop authors ("L.", "(Mill.) Gaertn."), lowercase. */
export function normTaxon(name: string): string {
  const out: string[] = []
  for (const w of name.replace(/\([^)]*\)/g, ' ').trim().split(/\s+/).filter(Boolean)) {
    if (out.length > 0 && (/^[A-Z]/.test(w) || w.endsWith('.') || w === '&')) break
    out.push(w)
  }
  return strip(out.join(' '))
}

/** Normalise a variety name for duplicate comparison. */
export const normVariety = (v: string): string => strip(v).replace(/[^a-z0-9]+/g, '')
