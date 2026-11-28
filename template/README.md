# Seedkeep — Seed Library Template

A calm, garden-themed Next.js template for cataloging seeds. Search, filter, and look up growing information for each plant.

## Getting started

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

## Customizing

| What | Where |
| --- | --- |
| Seed data (add, edit, remove seeds) | `lib/seeds.ts` |
| Seed illustrations | `public/images/seeds/` |
| Colors and radius | `app/globals.css` (`:root` tokens) |
| Fonts, site title, and SEO metadata | `app/layout.tsx` |
| Home page sections | `components/hero.tsx`, `components/seed-catalog.tsx` |
| Filter groups | `components/seed-filters.tsx` |
| Seed detail page | `app/seeds/[slug]/page.tsx` |

### Adding a seed

Add an object to the `SEEDS` array in `lib/seeds.ts`. Each seed needs a unique `slug`; its detail page is generated at `/seeds/<slug>`. Calendar months (`sowIndoors`, `sowOutdoors`, `harvest`) are numbers 1–12.

### Using a database

The catalog reads from the `SEEDS` array. To move to a database (e.g. Neon or Supabase), replace `SEEDS` and `getSeedBySlug` with queries that return the same `Seed` shape — the UI components don't need to change.
