// GitHub hand-off: the site is static and never holds tokens. Edits open on github.com as a pre-filled
// change that the owner reviews and commits (directly to main or as branch + pull request).
export const GH_REPO = process.env.NEXT_PUBLIC_GITHUB_REPO
export const GH_BRANCH = 'main'
/** Longest URL we trust to survive browsers, proxies and GitHub (largest packet today: ~22.8k, so packets always fall back). */
export const MAX_URL = 8000

export const newFileUrl = (path: string, value?: string) =>
  `https://github.com/${GH_REPO}/new/${GH_BRANCH}?filename=${encodeURIComponent(path)}${value !== undefined ? `&value=${encodeURIComponent(value)}` : ''}`
export const editFileUrl = (path: string) => `https://github.com/${GH_REPO}/edit/${GH_BRANCH}/${path}`

export type HandOff = { url: string; copied: boolean; hint: string }

/**
 * Decide what to open for a file.
 * - existing file: edit page cannot be pre-filled -> clipboard + edit page
 * - new file, URL short enough: pre-filled new-file page
 * - new file, URL too long: clipboard + new-file page with filename only
 */
export function planHandOff(path: string, json: string, exists: boolean): HandOff {
  if (exists) return { url: editFileUrl(path), copied: true, hint: 'Inhalt ist kopiert. In GitHub: Alles markieren (Strg+A) und einfügen (Strg+V), dann „Commit changes…“.' }
  const full = newFileUrl(path, json)
  if (full.length <= MAX_URL) return { url: full, copied: false, hint: 'GitHub ist mit dem Inhalt vorausgefüllt. Prüfen und „Commit changes…“ klicken.' }
  return { url: newFileUrl(path), copied: true, hint: 'Inhalt einfügen (ist kopiert): Strg+V im Editor, dann „Commit changes…“.' }
}

/** Copy if needed, then open GitHub in a new tab. Returns the hint, and the url if the popup was blocked. */
export async function runHandOff(h: HandOff, json: string): Promise<{ ok: boolean; text: string; blockedUrl?: string }> {
  let copyFailed = false
  if (h.copied) {
    try { await navigator.clipboard.writeText(json) } catch { copyFailed = true }
  }
  const w = window.open(h.url, '_blank')
  if (w) w.opener = null
  const text = copyFailed ? 'Kopieren nicht möglich – bitte „JSON kopieren“ (unter „Weitere Optionen“) benutzen. ' + h.hint : h.hint
  return { ok: !copyFailed, text, blockedUrl: w ? undefined : h.url }
}
