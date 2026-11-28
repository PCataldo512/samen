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
