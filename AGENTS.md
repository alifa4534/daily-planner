# AGENTS.md — working in My Daily Planner

Guidance for AI coding agents (and humans) changing this repository. Read this before editing.

## Project purpose

A private, single-user daily planner web app: tasks, habits, a 25-minute focus timer, quick notes,
a month calendar, statistics, a profile, and JSON backup/restore. It is a **client-only static
site** — no backend, no database, no accounts, no network calls. All state lives in the browser's
`localStorage`. The UI copy and formatting defaults are aimed at English-speaking users in
Bangladesh (en-GB style dates, 12/24-hour preference).

Live demo: <https://site-ca068f547faa4a3596ff816c0634224e.freebuff.page/>

## Stack

| Piece | Version |
| --- | --- |
| React + React DOM | 19.3.1 (`^19.1.1`) |
| Vite | 7.3.7 (`^7.1.0`) |
| `@vitejs/plugin-react` | 5.2.0 (`^5.0.0`) |
| Fonts | `@fontsource/dm-sans`, `@fontsource/fraunces` (both 5.3.0) |
| Language | JavaScript + JSX, plain CSS. **No TypeScript, no CSS modules, no router library, no state library.** Unit tests use Node's built-in `node:test` runner — no test framework dependency. |

Node requirement (from Vite): `^20.19.0 || >=22.12.0`.

## Repository structure

```
index.html              HTML entry; theme bootstrap script applies saved theme before paint
vite.config.js          Vite config (host 0.0.0.0, port 3000) + service-worker build plugin
public/                 copied verbatim to dist: manifest.webmanifest, icons/, offline.html
pwa/sw.js               service-worker TEMPLATE with __BUILD_VERSION__ / __PRECACHE__ placeholders
src/main.jsx            entry: fonts, styles, render, service-worker registration
src/App.jsx             hash navigation, app state, all view wiring, export/import flows
src/styles.css          imports src/styles/{base,layout,views,views2,forms}.css
src/styles/             design tokens + layout + per-view styles
src/components/         one component per file; views, chrome (sidebar/bottom nav/drawer/top bar),
                        dialogs, icons
src/components/navigation.js  PRIMARY_NAV, MENU_NAV, NAV_PARENT, VIEW_IDS — the route registry
src/components/Icons.jsx      all inline SVG icons
src/hooks/useFocusTimer.js    timestamp-based countdown, persistence, completion
src/lib/                pure logic + storage: date.js, tasks.js, habits.js, focus.js,
                        profile.js, preferences.js, theme.js, pwa.js
tests/                  node:test unit tests for the pure logic (npm test)
docs/                   product datasheet + README screenshots
scripts/e2e.mjs         optional Playwright smoke test (not an app dependency)
scripts/pwa.mjs         optional Playwright PWA/offline checks, expects preview on port 4173
scripts/generate-icons.mjs  regenerates public/icons from one SVG design
```

## Commands

```bash
npm ci                 # reproducible install (preferred)
npm run dev            # dev server, http://localhost:3000, no service worker
npm run build          # production build into dist/ (72 modules, ~2s)
npm run preview        # serve dist/ locally, http://localhost:4173
npm test               # node --test tests/ (unit tests, no extra install)
```

There is **no** `start` script and no lint script. Unit tests run on `node:test`; keep them
dependency-free and do not introduce a test framework unless asked.

## Testing / verification expectations

After any change to `src/`, `public/`, `pwa/` or `vite.config.js`:

1. `npm run build` must exit 0 with no warnings that indicate broken asset resolution.
2. Check the change in a real browser at 390 px wide **and** desktop width — this app is
   mobile-first, and both layouts are supported.
3. For anything touching storage, filters, sorting, the timer or import/export, exercise the flow
   manually (add → reload → still there; export → import).
4. For anything touching the service worker, manifest or icons, run `npm run build` then
   `npm run preview -- --port 4173 --strictPort` and confirm `/sw.js` and
   `/manifest.webmanifest` return 200 and `dist/sw.js` contains no `__BUILD_VERSION__` /
   `__PRECACHE__` placeholders.
5. Playwright is optional and intentionally not a dependency; if you use it, install with
   `npm install --no-save playwright` and never commit `node_modules/` or `artifacts/`.

A build does not prove UI correctness. Say what you actually ran.

## Contracts that must not be broken

### 1. `localStorage` keys — never rename

| Key | Owner module |
| --- | --- |
| `my-daily-planner:v1` | `src/lib/tasks.js` (`STORAGE_KEY`) — `{ tasks, notes }` |
| `my-daily-planner:theme` | `src/lib/theme.js` (`THEME_KEY`) |
| `my-daily-planner:habits:v1` | `src/lib/habits.js` (`HABITS_KEY`) |
| `my-daily-planner:focus:v1` | `src/lib/focus.js` (`FOCUS_KEY`) |
| `my-daily-planner:profile` | `src/lib/profile.js` (`PROFILE_KEY`) |
| `my-daily-planner:preferences:v1` | `src/lib/preferences.js` (`PREFERENCES_KEY`) |

Renaming a key silently discards every existing user's data. New features must use a **new**
namespaced key and must not overwrite `my-daily-planner:v1`. Read/write storage through the `src/lib`
modules (each handles JSON parsing, defaults and corruption fallbacks) — not with raw
`localStorage` calls inside components.

### 2. Backup schema compatibility

Export format: `{ app, version: 2, exportedAt, tasks, notes }`. Import must keep accepting:

- that envelope, **and** a bare array of tasks (legacy),
- tasks without `category` (legacy) and unknown category values (treated as no category),
- and must validate every task before replacing data, asking for confirmation first.

Habit, focus, profile and preference data are intentionally **not** in the backup. Do not add them
without an explicit request and a version bump that still reads v2 files.

### 3. Hash-based navigation

Views are selected by URL hash (`#home`, `#tasks`, `#timer`, `#stats`, `#profile`, `#calendar`,
`#notes`, `#backup`, `#settings`, `#help`). `src/App.jsx` listens to `hashchange`, and
`src/components/navigation.js` exports `VIEW_IDS`, `PRIMARY_NAV`, `MENU_NAV` and `NAV_PARENT`.

- Do not rename existing view ids — deep links and the service worker's cached shell assume them.
- A new view must be added to `VIEW_IDS` **and** to `MENU_NAV` (and `NAV_PARENT` so the right tab
  stays highlighted), or the hash will not resolve.
- Do not introduce a router library or path-based routes: the app is hosted on static hosts with no
  rewrite rules.

## Conventions in this codebase

- **Named exports** everywhere (`export function TaskCard(...)`), never default exports for
  components; imports include the extension (`./components/TaskCard.jsx`).
- One component per file in `src/components/`; views render a `<PageHeader>` and are composed in
  `src/App.jsx`, not nested routers.
- Pure logic, storage and formatting belong in `src/lib/*.js`; hooks in `src/hooks/`; components
  stay presentational plus local UI state.
- Styling is plain CSS split by concern (`base`, `layout`, `views`, `views2`, `forms`) and imported
  once from `src/styles.css`. Use existing custom properties/tokens rather than hard-coded colours.
  There are no CSS modules and no CSS-in-JS.
- Icons are inline SVG components in `src/components/Icons.jsx`.
- Accessibility expectations already in the code: keyboard-operable dialogs with focus handling,
  `aria-*` labels on icon buttons, visible focus, and `prefers-reduced-motion` support. Keep them.
- Dates are handled with `src/lib/date.js` helpers (`toISODate` and friends) — use those rather than
  ad-hoc `new Date().toISOString().slice(0,10)` logic, which breaks local-time correctness.

## PWA / service worker notes

- `pwa/sw.js` is a **template**. `vite.config.js` computes a content hash, injects
  `__BUILD_VERSION__` (cache name) and `__PRECACHE__` (list of emitted files), and writes
  `dist/sw.js`. Never hand-edit `dist/sw.js`, and never remove the placeholders from the template.
- Precaching enumerates everything in `dist/`, so adding an asset requires no manual list update —
  but it must end up in the build output (i.e. under `public/` or imported so Vite emits it).
- The worker is registered only in production (`src/lib/pwa.js` gates on `import.meta.env.PROD`).
  Do not enable it in development: it breaks hot reload with stale cached responses.
- Keep the worker limited to same-origin GET caching. It must never read or write `localStorage`,
  and must not cache non-GET requests or third-party URLs (there are none).
- Root-relative paths are intentional; the app is deployed at a domain root. Sub-path support would
  require coordinated changes to the manifest, the worker scope and Vite's `base`.

## Dependencies

- Do not add dependencies for anything achievable with React and the existing Vite setup. The
  dependency set is deliberately four packages (plus two dev plugins); the app is ~0.6 MB of source.
- Do not upgrade existing dependencies as part of an unrelated change. Upgrades change the built
  asset hashes and must be justified and verified separately.
- If a dependency is genuinely required, commit `package.json` **and** `package-lock.json` together
  and confirm a clean `npm ci && npm run build` still works.

## Security expectations

- This project must stay free of secrets: no API keys, tokens, passwords or `.env` files in the
  repository. There is nothing to authenticate to, so anything secret-looking is a mistake.
- No external network calls, analytics, trackers, remote fonts or third-party scripts.
- Any content rendered from user input (task titles, notes, display name) must stay in React text
  nodes — do not introduce `dangerouslySetInnerHTML` or raw HTML injection.
- Imported JSON is untrusted: keep validating structure and task fields before persisting, and keep
  the "ask before replacing data" confirmation.
- localStorage access is wrapped in try/catch in the storage modules (private mode / disabled
  storage); preserve that resilience.

## Hard rules

1. **Do not touch production-sensitive files casually.** `src/**`, `pwa/sw.js`, `public/**`,
   `index.html`, `vite.config.js` and the lockfile are all part of a verified production build whose
   output hashes were checked against the live deployment. Change them only for the task at hand,
   and rebuild to confirm nothing unrelated moved.
2. **No backend, auth or database.** Do not add a server, API routes, a cloud database, sessions or
   sign-in unless the user explicitly asks for that architectural change. The product's selling
   point is local-only privacy.
3. **Do not rename storage keys, backup fields, hash routes or `VIEW_IDS`.** See the contracts
   above. Additive changes only, with legacy data still readable.
4. **Do not commit generated output.** `node_modules/`, `dist/`, `freebuff-sites-build/`,
   `artifacts/` and logs are git-ignored on purpose; keep them out of commits.
5. **Verify before reporting.** Run the relevant build/browser check for what you changed and state
   exactly what you ran — do not describe untested behaviour as working.
6. **Do not deploy or push** unless the user asks for it.
