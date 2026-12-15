# Obioma

Offline-first pattern drafting and fabric layout for tailors. Enter a client's measurements in inches or centimetres to draft a graded bodice, sleeve and skirt, nest pieces onto 36″, 45″ or 60″ folded fabric, export true-size SVGs, or print tiled 1:1 A4/Letter cutting guides.

## Stack

- Next.js 15 (App Router, TypeScript)
- Pure SVG parametric pattern & fabric auto-nest engine (`src/lib/draft.ts`)
- Offline-first device storage (`src/lib/store.ts`) + Service Worker (`public/sw.js`)
- `lucide-react` icons, `Instrument Sans` and `IBM Plex Mono` via `next/font`

## Local development

```bash
npm install
npm run dev
```

## Production build & checks

```bash
npm run typecheck
npm run build
npm run start
```

## Deploying to Vercel

1. Push this repository to GitHub, GitLab or Bitbucket (or run `npx vercel`).
2. Import the project in Vercel — the Next.js framework preset is detected automatically.
3. Optional environment variable: `NEXT_PUBLIC_SITE_URL` (e.g. `https://obioma.app`) for canonical Open Graph, `robots.txt` and `sitemap.xml` URLs. When omitted, Vercel's `VERCEL_PROJECT_PRODUCTION_URL` is used automatically.
