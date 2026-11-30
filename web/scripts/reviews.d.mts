export const REVIEW_FIELDS: string[]
export type ReviewFile = { art: string; status: 'geprueft'; checked_by: 'mensch'; checked_on: string; note?: string; fields?: string[] }
export function validDate(s: unknown): boolean
export function checkReview(file: string, r: unknown, knownArten?: Set<string>): string[]
export function loadReviews(dataDir: string, knownArten?: Set<string>): { reviews: Map<string, ReviewFile>; errors: string[] }
export function mergeReview<T extends { review?: unknown }>(art: T, review?: ReviewFile | null): T
