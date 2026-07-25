# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Frontend (`frontend/`)
```bash
npm run dev       # Start Vite dev server
npm run build     # Build to single HTML file (vite-plugin-singlefile)
npm run preview   # Preview production build
```

### Backend (`backend/`)
```bash
npm run dev        # ts-node-dev with hot reload
npm run build      # Compile TypeScript → dist/
npm run start      # Run compiled dist/index.js
npm run schema     # Apply schema.sql to the database (drops and recreates tables)
npm run seed       # Seed sample registrations
npm run seed:admin # Create admin accounts
```

> There are no tests in this codebase.

## Environment Variables

**Backend** requires a `.env` file with:
```
DATABASE_URL=        # Neon PostgreSQL connection string
JWT_SECRET=          # JWT signing secret
CLIENT_URL=          # Frontend origin for CORS

# Email (Brevo transactional API — not SMTP)
BREVO_API_KEY=
EMAIL_FROM=
EMAIL_FROM_NAME=
EMAIL_REPLY_TO=

# Event details injected into email templates
EVENT_NAME=
EVENT_DATE=
EVENT_TIME=
EVENT_VENUE=
SUPPORT_CONTACT=
CTA_LINK=
HERO_IMAGE_URL=
LOGO_IMAGE_URL=

# Google Forms auto-sync (optional — skipped if missing)
GOOGLE_SHEET_ID=
GOOGLE_SERVICE_ACCOUNT_EMAIL=
GOOGLE_PRIVATE_KEY=
GOOGLE_SHEET_NAME=
EMERGENCY_GOOGLE_SHEET_ID=   # Optional second sheet
```

**Frontend** requires:
```
VITE_NEON_API_URL=   # Backend API base URL (e.g. https://api.example.com/api)
```
If `VITE_NEON_API_URL` is absent, the frontend falls back to `/api` (same-origin proxy).

## Architecture

### User Status Lifecycle
Every registrant moves through these statuses: `registration → selected → waiting → present`
- `registration`: just signed up, not yet processed
- `selected`: chosen to attend, QR generated and email sent
- `waiting`: placed on waiting list
- `present`: scanned in at the event

### Backend (`backend/src/`)
- **Express 5** REST API on PostgreSQL (Neon)
- Route middleware chain: `requireAuth` (JWT Bearer) → `requireRole(["admin"])` applied globally at mount time. Only `/api/auth/*` and `/api/registrations` (GET) and `/api/scanner` are accessible to non-admins.
- Two roles: `admin` (full access) and `scanner` (scan + present pages only)
- `req.admin` is populated by `authMiddleware` with the JWT payload including `role`
- **Google Auto Sync**: runs every 15 seconds via `startGoogleAutoSync()` in `services/googleAutoSync.ts`, importing new rows from a Google Sheet (connected to a Google Form). A second emergency sheet (`EMERGENCY_GOOGLE_SHEET_ID`) is synced in the same cycle.
- **Email**: uses Brevo Transactional API (`@getbrevo/brevo`). Each invitation email attaches the QR as PNG and a PDF pass (trilingual: English/Hindi/Marathi, built with pdfkit + Poppins font from `src/fonts/`).
- DB schema is in `src/db/schema.sql`. Run `npm run schema` to apply it (destructive — drops tables first).

### Frontend (`frontend/src/`)
- **React 19 + Vite + Tailwind CSS 4** — builds to a single bundled HTML file (`vite-plugin-singlefile`)
- Path alias `@` → `src/`
- **Two Zustand stores**:
  - `useAuthStore` (persisted as `bandhilki-auth`): JWT token, admin profile, `isAuthenticated`, `isHydrated`. On cold start, `AppRouter` calls `refreshMe()` to validate the stored token against `/api/auth/me`.
  - `useBandhilkiStore` (settings slice persisted as `bandhilki-settings`): all registrant users, scanner state, settings. Settings are the only persisted slice; users are always fetched fresh.
- **Realtime polling** (`hooks/useRealtimeRegistrations.ts`): polls `/api/registrations` every 5 s (active tab) or 30 s (hidden tab). All store mutations use optimistic updates; polling reconciles divergence. This hook is mounted globally via `GlobalPoller` in `AppRouter` so all pages share one polling instance.
- **Offline scanning** (`services/offlineDb.ts`): IndexedDB database (`BandhilkiOfflineDB`) with three stores — `attendees` (full attendee list cached from server), `offlineScans` (pending scans to sync), `syncMeta` (download/sync timestamps). Enables QR scanning without internet; pending scans are uploaded on reconnect.
- **API layer** (`services/api.ts`): `apiFetch<T>()` reads the JWT from localStorage (`bandhilki-auth` key) to avoid circular imports with the auth store. All responses follow `{ success, message?, data? }`.
- **Route guards**: `RequireAuth` component checks `allowedRoles`. Scanners can only access `/scanner`, `/present`, and `/profile`.

### Role-Page Matrix
| Page | admin | scanner |
|------|-------|---------|
| Dashboard, Registrations, Selected, Waiting, Settings | ✓ | — |
| Scanner, Present, Profile | ✓ | ✓ |
