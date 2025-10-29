# timestripe-react

Open-source time and goal management tool inspired by Timestripe. Built with React 19 + TypeScript + Vite. Local-first with IndexedDB, optional cloud sync via Supabase, drag-and-drop planning across horizons (days/weeks/months/years), calendar containers, progress timeline, and insights.

## Highlights
- Local-first: durable storage in IndexedDB; works fully offline
- Optional cloud sync (Supabase Postgres + Auth + Realtime)
- Hierarchical goals with custom order and pinning
- Multi-views: Horizons (Days/Weeks/Months/Years), Calendar, Progress, Workspace, Insights
- Drag-and-drop (dnd-kit) across containers and columns
- Workspaces: integer IDs, default workspace id=0
- Persistent settings: theme (system/light/dark), sorting, filters
- Clean architecture: contexts + services + utilities; KISS, SOLID, DRY, YAGNI

## Quick Start
Prerequisites
- Node.js 18+ and npm

Install and run
- Install: `npm install`
- Dev server: `npm run dev` (Vite, opens at `http://localhost:3000`)
- Build: `npm run build` (outputs to `dist/`)
- Preview: `npm run preview`
- Lint: `npm run lint` (ESLint, zero-warnings policy)

## Cloud Sync (Optional)
The app runs fully local without any backend. To enable cloud sync, configure Supabase and set environment variables.

Environment variables (.env)
```
# Enable sync (true/false)
VITE_SYNC_ENABLED=true

# Supabase project credentials
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY

# Optional: background sync interval (ms)
VITE_SYNC_INTERVAL=10000
```
Notes
- Do not commit real credentials. Keep `.env` out of version control in your own fork.
- Without `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY`, sync is automatically disabled at runtime.

Supabase setup
- Apply SQL in `docs/supabase-schema.sql` via Supabase SQL Editor (tables, triggers, RLS).
- Optional near-real-time: enable `postgres_changes` on `public.sync_changes` and subscribe (see `src/contexts/SyncContext.tsx`).
- More details in `docs/cloud-sync.md`.

## Project Structure
- `src/` React + TypeScript source
  - `components/` UI components (views: horizons, calendar, progress, workspace, insights)
  - `hooks/` Reusable hooks
  - `utils/` Cross-cutting utilities (time, sorting, drag helpers)
  - `services/` Side-effects and data access (IndexedDB, sync, Supabase)
  - `contexts/` App state (Data, Settings, Auth, Sync, Notification)
  - `styles/` SCSS and theme tokens
  - `types/` Domain types
- `docs/` Project docs (`cloud-sync.md`, `supabase-schema.sql`)
- `index.html` SPA entry
- `vite.config.ts` Minimal Vite config
- `dist/` Build output

## Architecture Overview
Local-first storage
- IndexedDB database `TimestripeDB` via `src/services/IndexedDBService.ts`.
- Entities: `goals`, `workspaces`, `activityLogs`, `sync_outbox`, `sync_state`.

Domain service
- `src/services/DataService.ts` orchestrates CRUD, hierarchy, logs, workspace ops; enqueues outbox records for async sync.

Sync orchestration (Supabase)
- `src/services/SyncOutboxService.ts`: enqueue upsert/delete; batch push; retry bookkeeping
- `src/services/SyncStateService.ts`: server version and cursors for incremental pull
- `src/services/SupabaseSyncService.ts`: push outbox → pull `sync_changes` → LWW merge; delete-wins semantics; activity log push/pull
- `src/contexts/SyncContext.tsx`: sync state machine and triggers (online/visibility/interval/realtime)

State and settings
- `src/contexts/DataContext.tsx`: exposes goals by horizons, pinned/favorites, workspaces, and all write APIs
- `src/contexts/SettingsContext.tsx`: theme (system/light/dark), date display, sort states (column/view/container), filters
- `src/contexts/AuthContext.tsx`: Supabase auth (password/OTP/OAuth), session wiring

Drag-and-drop
- `@dnd-kit/core`, `@dnd-kit/sortable` power drag-and-drop; helpers in `src/utils/*drag*.ts`.

Consistency model
- Eventual consistency across devices; record-level last-write-wins; deletes take precedence.

## Development Guidelines
- Code style: TypeScript + React 19, 2-space indent, single quotes, minimal semicolons, consistent imports
- Naming: `PascalCase` for components/types; `camelCase` for vars/functions; `SCREAMING_SNAKE_CASE` for constants; hooks prefixed with `use`
- Structure: UI in `components/`, domain utilities in `utils/`, side-effects/data in `services/`, state in `contexts/`
- Conventional Commits for PRs (e.g., `feat: add pinned goals`)
- Testing: not integrated; recommended Vitest + React Testing Library

## Browser Requirements
- Modern evergreen browsers with IndexedDB and `crypto.randomUUID()` support

## License
- ISC (see `package.json`)
