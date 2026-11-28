/** Prefix for non-<Link> URLs (fetch, <img>, <a download>) when deployed under a GitHub Pages subpath. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
export const withBase = (p: string) => `${BASE_PATH}${p.startsWith('/') ? p : `/${p}`}`
