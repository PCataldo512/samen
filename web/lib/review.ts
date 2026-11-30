import type { ArtRecord } from './types'

export const REVIEW_GROUPS = [
  { key: 'timing', label: 'Zeitplan' },
  { key: 'soil', label: 'Boden' },
  { key: 'size', label: 'Größe & Platz' },
  { key: 'climate', label: 'Klimaansprüche' },
  { key: 'companions', label: 'Nachbarn' },
  { key: 'clearing', label: 'Abräumen' },
  { key: 'pricking', label: 'Pikieren' },
] as const

export type ReviewState = 'platzhalter' | 'entwurf' | 'ki' | 'mensch'
export const REVIEW_STATE_LABELS: Record<ReviewState, string> = {
  platzhalter: 'Platzhalter',
  entwurf: 'Entwurf',
  ki: 'KI-geprüft',
  mensch: 'Von Hand geprüft',
}

/** Collapses review.status + checked_by into the four states shown to people. */
export function reviewState(status: string | null | undefined, by?: string | null): ReviewState {
  if (status === 'geprueft' && by !== 'ki') return 'mensch'
  if (status === 'geprueft' || status === 'recherchiert') return 'ki'
  if (status === 'platzhalter') return 'platzhalter'
  return 'entwurf'
}

export const fmtDate = (iso?: string | null) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('.') : iso ?? '')

export const reviewOf = (art: ArtRecord) => reviewState(art.review?.status, art.review?.checked_by)
