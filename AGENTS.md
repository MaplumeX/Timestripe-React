# Repository Guidelines

This guide summarizes structure, conventions, and workflows for contributing to the OpenHorizons (Timestripe React) codebase.

## Project Structure & Module Organization
- `src/components/`: UI modules (horizons, progress, common, icons).
- `src/hooks/`: reusable hooks (e.g., `task/*`).
- `src/contexts/`: app state (`DataContext`, `SettingsContext`).
- `src/services/`: data access (`IndexedDBService`, `DataService`).
- `src/utils/`: dates, sorting, drag helpers.
- `src/styles/`, `src/types/`.
- Vite entry: `index.html`, config: `vite.config.ts`.
- Example app: `example/` (CRA). Build output: `dist/` (do not edit).

## Build, Test, and Development Commands
- Install: `npm ci` (or `npm install`).
- Dev server: `npm run dev` (Vite on http://localhost:3000).
- Lint: `npm run lint` (ESLint, no warnings allowed).
- Build: `npm run build` (type-checks via `tsc`, outputs to `dist/`).
- Preview: `npm run preview` (serve production build).
- Example tests: `cd example && npm test` (Jest + React Testing Library).

## Coding Style & Naming Conventions
- TypeScript (strict). Prefer explicit types over `any`.
- React function components; file names in `PascalCase` (e.g., `TaskItem.tsx`).
- Hooks start with `use*` and use `camelCase` (e.g., `useTaskState`).
- Use named exports; colocate component styles (e.g., `Component.css`) when present.
- Run `npm run lint` before committing.

## Testing Guidelines
- Root project currently has no test runner. If adding tests, colocate `*.test.ts(x)` next to code and follow React Testing Library patterns.
- Example app’s Jest setup lives in `example/src/setupTests.js`.
- No strict coverage threshold yet; include tests for new logic and bug fixes.

## Commit & Pull Request Guidelines
- Conventional commits: `feat:`, `fix:`, `chore:` (as in repo history). Example: `feat: optimize preview animation`.
- PRs: clear description, linked issues, and screenshots/GIFs for UI changes. Keep changes scoped and update docs when behavior changes.

## Security & Configuration Tips
- Don’t commit secrets. If env vars are added, use Vite’s `VITE_` prefix and `.env.local` (gitignored).
- Local server port is set in `vite.config.ts` (`3000`).

