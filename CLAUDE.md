# CLAUDE.md — My Daily Planner

Client-only React + Vite daily planner (tasks, habits, focus timer, notes, calendar, stats,
profile, JSON backup). Static build, **no backend, no database, no auth, no external APIs**; all
state is in `localStorage`. Full repository guidance lives in [AGENTS.md](AGENTS.md) — read it for
structure, conventions and detail. This file is the short, safety-critical version.

## Commands

```bash
npm ci                 # reproducible install (Node ^20.19.0 || >=22.12.0)
npm run dev            # http://localhost:3000 (dev server, no service worker)
npm run build          # dist/ (72 modules)
npm run preview        # serve dist/ at http://localhost:4173
npm test               # node --test tests/ (unit tests, no extra install)
```

There is no `start` or lint script. Unit tests run on Node's built-in test runner over `tests/` and
must stay dependency-free. Playwright is optional (`npm install --no-save playwright`, then
`node scripts/e2e.mjs` / `node scripts/pwa.mjs`) and must never be committed.

## Layout

```
index.html, vite.config.js, package.json, package-lock.json
public/            manifest.webmanifest, icons/, offline.html   (copied to dist)
pwa/sw.js          service-worker TEMPLATE (build injects __BUILD_VERSION__ / __PRECACHE__)
src/main.jsx       entry + SW registration
src/App.jsx        hash navigation, app state, view wiring
src/components/    one named-export component per file; navigation.js defines VIEW_IDS/NAV
src/hooks/         useFocusTimer.js
src/lib/           pure logic + all storage access (tasks, habits, focus, profile, preferences,
                   theme, date, pwa)
src/styles/        base, layout, views, views2, forms CSS (imported by src/styles.css)
scripts/           optional Playwright tooling, not app dependencies
```

## Never break these contracts

- **Storage keys** (renaming silently deletes user data): `my-daily-planner:v1` (`{tasks, notes}`),
  `:theme`, `:habits:v1`, `:focus:v1`, `:profile`, `:preferences:v1`. Add new namespaced keys for new
  features; never overwrite `my-daily-planner:v1`. Go through `src/lib/*` instead of raw
  `localStorage` in components.
- **Backup schema**: export `{ app, version: 2, exportedAt, tasks, notes }`; import must still
  accept that envelope and a bare task array, tolerate missing/unknown `category`, validate every
  task, and ask before replacing data. Habits/focus/profile/preferences are intentionally excluded.
- **Hash routes**: `#home #tasks #timer #stats #profile #calendar #notes #backup #settings #help`.
  Adding a view means updating `VIEW_IDS`, `MENU_NAV` and `NAV_PARENT` in
  `src/components/navigation.js`. No router library, no path routes, no renames.
- **Service worker**: `pwa/sw.js` is a template — keep the placeholders, never hand-edit
  `dist/sw.js`, keep caching same-origin GETs only, and keep registration production-only
  (`import.meta.env.PROD`). It must never touch `localStorage`.

## Conventions

- JavaScript + JSX, plain CSS (no TypeScript, no CSS modules, no state/router libraries).
- Named exports only; imports include extensions (`./components/TaskCard.jsx`).
- Pure logic/storage/date formatting in `src/lib/`; components stay presentational; icons come from
  `src/components/Icons.jsx`; use `src/lib/date.js` for local-date handling.
- Reuse existing CSS tokens in `src/styles/*` instead of new hard-coded colours. Keep keyboard/
  focus/`aria-*`/`prefers-reduced-motion` support intact.
- Do not add dependencies or upgrade existing ones for unrelated work; a real addition must update
  `package.json` + `package-lock.json` together and pass a clean `npm ci && npm run build`.

## Safety rules

1. `src/**`, `pwa/sw.js`, `public/**`, `index.html`, `vite.config.js`, `package.json` and
   `package-lock.json` back a verified production build — change them only as the task requires.
2. No backend, auth, cloud database or external API. Do not add one unless explicitly requested.
3. No secrets, no analytics, no remote fonts/scripts, no `dangerouslySetInnerHTML`.
4. Never commit `node_modules/`, `dist/`, `freebuff-sites-build/`, `artifacts/` or logs.
5. Run `npm run build` (plus a browser check for UI/storage changes) and report exactly what you ran.
6. Do not deploy or push without an explicit request.
