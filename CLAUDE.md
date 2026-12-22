# CLAUDE.md

This file provides guidance for working in this repository.

## Scope

This repository (`bandhilki-page`) hosts the **standalone Bandhilki landing page** (`frontend/`). All backend code, database dumps, organizer portal pages, authentication stores, scanner services, and portal-only dependencies have been removed.

## Commands (`frontend/`)

```bash
npm run dev       # Start Vite dev server
npm run build     # Build to single HTML file (vite-plugin-singlefile)
npm run preview   # Preview production build
npx tsc --noEmit  # TypeScript check (must exit 0)
```

> There are no automated unit tests configured in `frontend/package.json`.

## Architecture (`frontend/src/landing/`)

- **React 19 + Vite 7 + Tailwind CSS 4 + Three.js + GSAP + Framer Motion**
- Routing (`routes/AppRouter.tsx`): `/` renders `HomePage`; unknown paths redirect safely to `/`. Zero API calls or authentication checks.
- External 3D assets live under `frontend/public/assets/models/`:
  - `master_hand_final.glb`
  - `circle_transforms.json`
  - `circle-fallback.webp`
- **Single persistent WebGL scene** (`BandhilkiKnotScene.tsx`) with one shared GSAP master timeline (`animations/cinematicIntroTimeline.ts`) driving camera orbit, traveling light sweep, aperture glow, shared `<h1>BANDHILKI</h1>` monumental-to-hero morph, and staggered UI reveals.
