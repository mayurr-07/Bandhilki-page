# BANDHILKI — Landing Page

Standalone public-facing landing page for **Bandhilki (बांधिलकी)** — *Some connections deserve to be experienced.*

## Structure

- `frontend/`: React 19 + Vite + Tailwind CSS 4 landing application featuring the five-hand *Circle of Belonging* 3D sculpture (`frontend/public/assets/models/`), 5-phase cinematic intro timeline, and *Exhibition Bleed* hero.

## Development

```bash
cd frontend
npm install
npm run dev
```

## Build & Preview

```bash
cd frontend
npm run build
npm run preview
```

Builds a self-contained `frontend/dist/index.html` via `vite-plugin-singlefile` while keeping the 3D assets (`master_hand_final.glb`, `circle_transforms.json`, `circle-fallback.webp`) external under `frontend/dist/assets/models/`.
