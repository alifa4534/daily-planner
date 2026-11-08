# My Daily Planner

A simple, private daily task planner for students, freelancers and everyday users in Bangladesh.
All tasks and notes are stored in the browser with `localStorage` — no accounts, backend, or external APIs.

## Live demo

A production build of this project is deployed at:

<https://site-ca068f547faa4a3596ff816c0634224e.freebuff.page/>

No login, no account, and no demo credentials are required — the demo opens straight into the
planner and stores its data in your own browser. A one-page summary is available in the
[product datasheet](docs/datasheet.md).

## Headline features

1. **Habit streaks** — four daily habits with seven-day dots, weekly counts, current and best
   streaks, and perfect-day tracking.
2. **Timestamp-safe focus timer** — a 25-minute session driven by an absolute end time, so reloads,
   background tabs and device sleep are reconciled against the real clock.
3. **Derived stats and achievements** — completion rate, focus totals, best habit streak, weekly
   chart and milestones computed at render time from the stored records.
4. **Month calendar with task indicators** — every day with tasks is dotted, days whose tasks are
   all complete are filled, and the selected day's task list sits alongside.
5. **Legacy-compatible JSON backup/restore** — export the version 2 envelope, import it or a bare
   legacy task array, with validation and a confirmation before data is replaced.

## Screenshots

Real captures of version 1.0.0 at 1440 px wide, light theme, with sample data.

| Habit streaks — Home | Timestamp-safe focus timer |
| --- | --- |
| ![Home dashboard with task list and habit streak cards](docs/screenshots/home-habit-streaks-1440.png) | ![Focus timer with circular countdown](docs/screenshots/focus-timer-1440.png) |

| Derived stats and achievements | Month calendar with task indicators |
| --- | --- |
| ![Stats overview with completion ring, weekly chart and habit check-ins](docs/screenshots/stats-1440.png) | ![Month calendar with task dots and the selected day list](docs/screenshots/calendar-1440.png) |

| Legacy-compatible JSON backup/restore |
| --- |
| ![Backup and restore page with export and import controls](docs/screenshots/backup-1440.png) |

## Features

- Mobile-first dashboard with a time-aware greeting, full date, motivational line, notification panel and light/dark control
- Today's tasks card with real saved tasks, checkboxes, completed count, progress bar and add shortcut
- Functional habit tracker for Reading, Exercise, Drink Water and Meditation, with seven-day dots, weekly counts and current streaks
- 25-minute focus timer with Start, Pause, Resume, Reset, a circular countdown and session/minute tracking
- Five primary tabs — Home, Tasks, Timer, Stats, Profile — in a fixed, safe-area-aware mobile bar
- Hamburger menu with Dashboard, All Tasks, Calendar, Quick Notes, Progress Overview, Backup & Restore, Settings, Help & Support, plus a local profile footer
- Month calendar with task dots and a selected-day task list
- Stats screen with completion rate, focus sessions, best habit streak, weekly task chart and category breakdown
- Profile with an initials avatar, all-time task/focus/habit metrics, a weekly overview and milestones computed only from saved check-ins
- Settings with an explicit name save/cancel flow, light/dark themes, 12/24-hour time display, Sunday/Monday week start, and a confirmed settings reset that leaves planner data untouched
- Add, edit, delete and complete tasks (title, optional description, due date/time, High/Medium/Low priority, optional category)
- Categories: Study, Work, Personal, Shopping, Other — with a category filter (including uncategorized legacy tasks)
- Search tasks by title or description, alongside the filter and category controls
- Filters: All, Today, Pending, Completed — with live counts
- Sort by priority, due date, or newest; overdue tasks are flagged
- Light and dark themes with the choice saved in this browser (light is the default)
- Quick notes area, friendly empty states, delete/clear-all confirmation dialogs and empty-title validation
- Export a JSON backup and import one with validation
- Installable PWA with a web app manifest, app icons, a service worker, offline support, and an Install button (native prompt where supported, iPhone instructions elsewhere)
- Responsive mobile app shell and desktop sidebar using the same visual language, keyboard-friendly dialogs and reduced-motion support

## Prerequisites

- **Node.js** `^20.19.0 || >=22.12.0` — the engine range declared by Vite 7 and
  `@vitejs/plugin-react` 5.
- **npm**, bundled with Node.js.

The verified clean build for this version ran on **Node 26.13.0 / npm 11.20.0**. The lower bounds
are the toolchain's declared requirement and were not themselves exercised. [HowToSetup.md](HowToSetup.md)
has the full clean-machine guide, deployment steps and troubleshooting.

## Run locally

```bash
npm ci           # reproducible install from package-lock.json
npm run dev      # http://localhost:3000
npm run build    # production build in dist/
npm run preview  # serve the production build at http://localhost:4173
```

Prefer `npm ci`, which installs exactly the versions in `package-lock.json`. `npm install` also
works but may resolve newer minor versions, which changes the generated asset file names.

There is **no `npm start` script** — the available scripts are `dev`, `build`, `preview` and `test`.
`npm run preview` is only for checking a production build locally; real hosting serves the
generated `dist/` directory from a static host or web server (see [Deploy](#deploy)).

The service worker is only registered in a production build. `npm run dev` deliberately skips it
so cached responses never interfere with Vite hot reload.

## Project structure

```
index.html
public/
  manifest.webmanifest      # PWA name, colors, start URL, and icons
  icons/                    # 192px, 512px, maskable, and Apple touch icons
  offline.html              # Standalone fallback page when the shell is unavailable
pwa/
  sw.js                     # Service worker template; the build injects the precache list
src/
  main.jsx                  # React entry point, bundled fonts + service worker registration
  App.jsx                   # Hash navigation, app state, dialogs, export/import flow
  styles.css                # Imports the design system split across styles/
  styles/
    base.css                # Tokens, reset, typography, buttons
    layout.css              # Header, sidebar, drawer, bottom nav, page shell
    views.css               # Home, tasks, habits, focus, notes, backup
    views2.css              # Stats, calendar, timer, profile, settings, help
    forms.css               # Dialogs, forms, install instructions
  components/
    AppSidebar.jsx          # Desktop navigation and local profile
    BottomNav.jsx           # Fixed five-tab mobile navigation
    Drawer.jsx              # Accessible hamburger menu (focus trap)
    TopBar.jsx              # Greeting, date, notifications, install and theme
    HomeView.jsx            # Dashboard composition
    TodayTasksCard.jsx      # Today's real tasks, progress and shortcut
    HabitStreakCard.jsx     # Habit check-ins, weekly counts and streaks
    FocusTimer.jsx          # Circular timer with controls and session totals
    TasksPanel.jsx          # Task list, filters, sort, empty states
    TaskCard.jsx            # Single task row
    TaskFormDialog.jsx      # Add/edit form with validation (incl. category)
    CalendarView.jsx        # Month calendar and selected-day tasks
    StatsView.jsx           # Progress overview and weekly chart
    ProfileView.jsx         # Avatar, real metrics, weekly overview and achievements
    SettingsView.jsx        # Name save, appearance, formats, privacy and reset
    HelpView.jsx            # Installation/storage/timer FAQ
    NotesView.jsx           # Quick notes page
    BackupView.jsx          # Export/import page
    NotificationBell.jsx    # Today's task, habit and timer summary popover
    PageHeader.jsx          # Shared page heading
    ThemeToggle.jsx         # Light/dark switch
    InstallPrompt.jsx       # Native install button + iPhone instructions
    Modal.jsx               # Accessible modal + confirm dialog
    NotesPanel.jsx          # Quick notes (localStorage-backed)
    DataPanel.jsx           # Export / import controls
    Icons.jsx               # Inline SVG icons
  hooks/
    useFocusTimer.js        # Timestamp-based countdown, persistence and completion
  lib/
    date.js                 # Local-date helpers, greeting ranges, en-GB/Bangladesh-friendly formatting
    tasks.js                # Storage schema, categories, task normalization, search/filter/sort, import validation
    habits.js               # Habit definitions, check-ins and streak calculation
    focus.js                # Focus session storage and clock helpers
    profile.js              # Display name and initials helpers
    preferences.js          # Time-format and week-start preferences
    theme.js                # Theme preference and applying data-theme
    pwa.js                  # Production-only service worker registration/update checks
scripts/e2e.mjs             # Optional Playwright smoke test for the core flows
scripts/pwa.mjs             # Optional Playwright checks for manifest, install, offline, updates
scripts/generate-icons.mjs  # Regenerates public/icons from one SVG design
tests/
  tasks.test.js             # node:test coverage for import, validation, filters and sorting
  habits.test.js            # node:test coverage for streaks and weekly counts
  date.test.js              # node:test coverage for date, greeting and due-date helpers
docs/
  datasheet.md              # One-page product datasheet
  screenshots/              # Current desktop screenshots used in this README
```

## Data

State is saved under the unchanged `my-daily-planner:v1` localStorage key as `{ tasks, notes }`.
Each task may also carry `category` (`study`, `work`, `personal`, `shopping`, `other`, or empty for
none). Old tasks and old backups without a category keep working and appear under "No category"
in the category filter.

The theme preference is stored separately under `my-daily-planner:theme` (`light` or `dark`) so
existing planner data is untouched. If the key is missing, the app starts in light mode.

The new personal features use their own keys and never overwrite task data:

- `my-daily-planner:habits:v1` — `{ completions: { reading: [...dates], exercise: [...], water: [...], meditation: [...] } }`
- `my-daily-planner:focus:v1` — `{ sessions: [...], timer: { state, endAt | remaining, duration, sessionId } }`
- `my-daily-planner:profile` — `{ name }`
- `my-daily-planner:preferences:v1` — `{ timeFormat: '12h' | '24h', weekStartsOn: 0 | 1 }`

Profile statistics and achievements are derived at render time from these stored records; they are
not separately generated or stored. Task totals include every saved task, focus totals include only
completed sessions, and the best habit streak is the longest consecutive run in the stored history.

Focus timing uses the absolute end time so background tabs, device sleep and reloads are reconciled
against the real clock. The current focus session and completed sessions are local to this browser.

Backups are JSON: `{ app, version: 2, exportedAt, tasks, notes }`. Import accepts that format or a
bare array of tasks, validates every task, and asks before replacing current data. The `category`
field is optional and unknown values are treated as no category. Habit, focus, profile and
preference data are intentionally not part of the task backup format.

## Install as an app

The app can be installed from a production build served over HTTPS. The Install button appears in
the header when the browser offers the native install prompt (for example Chrome on Android or
Edge/Chrome on desktop). It is hidden when the app is already running in standalone mode.

On iPhone and iPad, Safari does not fire the native prompt. The Install button opens instructions
instead: open the site in Safari, tap Share, choose **Add to Home Screen**, then tap **Add**.

Installing does not clear planner data from the browser. On iPhone, the Home Screen app has its
own website data container separate from Safari, so an already-installed app may start with empty
storage. Use **Export data** in Safari and **Import data** in the installed app to copy tasks over.
Export/import is the same JSON backup used elsewhere.

## Offline and updates

The production build generates `sw.js` and stamps it with a content hash. It precaches the app
shell (HTML, JS, CSS, manifest, icons, and the offline page). Navigations are network-first with a
cached-shell fallback, static assets are cache-first, and `offline.html` is used if no shell is
cached. The worker only handles same-origin GET requests for the app; it never reads or writes
`localStorage`, so tasks and notes remain owned by the page.

Every build with different output gets a new cache name. A new worker calls `skipWaiting()` and
claims open pages, deletes only old `my-daily-planner-*` caches, and is checked for updates on load
and when the app becomes visible again. Opening the installed app after an update serves the new
build; the old cached version is removed. Clearing site data also clears the offline cache, just
like clearing localStorage.

## Technical details

| Item | Value |
| --- | --- |
| Framework | React 19.3.1 with React DOM 19.3.1 (`^19.1.1` in `package.json`) |
| Build tool | Vite 7.3.7 (`^7.1.0`) with `@vitejs/plugin-react` 5.2.0, plus the service-worker plugin in `vite.config.js` |
| Language | JavaScript + JSX, plain CSS (no TypeScript) |
| Fonts | Self-hosted via `@fontsource/dm-sans` and `@fontsource/fraunces` 5.3.0 |
| Storage | Browser `localStorage` only |
| Database | None — no tables |
| Authentication | None — single local user, no accounts |
| Backend | None |
| Environment variables | None |
| External APIs | None |
| Views | 10 — Home, Tasks, Timer, Stats, Profile, Calendar, Quick Notes, Backup & Restore, Settings, Help & Support |
| PWA | Manifest, four icons, build-generated service worker and `offline.html` |
| Hosting | Static files over HTTPS (required for the service worker) |

## Deploy

The app builds to a static site — no server process, database, environment variable or backend is
involved. Build once and serve `dist/` over HTTPS:

```bash
npm ci
npm run build
```

Two deployment routes are supported. Neither needs provider-specific configuration from this
repository, and no specific provider setup has been tested for this project.

### Route 1 — Managed static hosting

Cloudflare Pages, Netlify, Vercel, GitHub Pages and similar hosts build and serve static output.

1. Run `npm ci`, then `npm run build`.
2. Deploy the generated `dist/` directory — upload it, or point the provider at the repository with
   build command `npm run build` and output directory `dist`.
3. Serve the site over **HTTPS**.
4. Publish at the **domain root**, because the manifest and service worker use root-relative paths.
5. No environment variables, server runtime, functions or database are required.

No SPA rewrite or catch-all rule is needed: view navigation is hash-based (`#tasks`, `#calendar`, …),
so there are no server-side routes.

### Route 2 — Self-hosted static web server

nginx or Apache on a VPS, or any static file server on a machine you control.

1. Run `npm ci`, then `npm run build`.
2. Copy the contents of `dist/` to the web server's document root, for example
   `sudo mkdir -p /var/www/my-daily-planner && sudo cp -r dist/. /var/www/my-daily-planner/`.
3. Serve that directory with nginx, Apache or another static web server, with HTTPS enabled.
4. Confirm `/`, `/sw.js`, `/manifest.webmanifest`, `/offline.html` and `/icons/*` return 200, and
   that `.webmanifest`, `.js`, `.css` and `.woff2` are served with standard MIME types.
5. To release an update, rebuild and copy the new `dist/` over the old files.

Service workers require HTTPS on a real host (localhost is treated as secure). Root-relative URLs
mean both routes must serve the app from the domain root; hosting under a sub-path would require
updating the manifest `start_url`/`scope`/icon paths and the service worker registration/scope
alongside Vite's `base`. Step-by-step setup and troubleshooting: [HowToSetup.md](HowToSetup.md).

## Unit tests

The pure logic has real unit tests built on Node's own test runner — no test dependency is added:

```bash
npm test        # node --test tests/
```

They cover task import validation (`parseImport` for the version 2 envelope, the legacy bare
array, unknown categories and invalid tasks), filter counts and sorting, habit streak and weekly
count calculations, and the date, greeting, week-boundary, time-format and overdue helpers.

## Tests (optional browser checks)

The smoke test drives a real browser through all five tabs, the hamburger menu, task
add/edit/delete/complete, filters, search, category filtering, habits, focus timer controls and
background completion, calendar, notes, stats, profile statistics and achievements, settings
name save/cancel, 12/24-hour and week-start preferences, reset confirmation, help, light/dark theme
persistence, greeting time windows, refresh persistence, export/import (including legacy tasks
without categories), and mobile/desktop layouts. It needs Playwright, which is not an app
dependency:

```bash
npm install --no-save playwright
npx playwright install chromium
npm run dev
node scripts/e2e.mjs
```

Screenshots and the report are written to `artifacts/` after the run.

The PWA checks run against the production preview, which must be on port 4173:

```bash
npm run build
npm run preview -- --port 4173 --strictPort
# in another terminal, from the project root:
node scripts/pwa.mjs
```

That suite validates the manifest, icon dimensions, Chrome installability, the service worker
precache, the Install button and iPhone instructions, standalone hiding, offline reloads and task
creation, the redesigned Notes navigation while offline, offline deep links, the `offline.html`
fallback, stale-cache cleanup, and that user data is unchanged. The native install dialog itself is browser UI, so the automated test triggers the
same `beforeinstallprompt` event and verifies the app calls the browser prompt.

To regenerate the PNG icons after changing the icon design:

```bash
node scripts/generate-icons.mjs
```

## Licence

My Daily Planner is proprietary software — **all rights reserved**. It is not released under an
open-source licence; copying, redistributing or reselling the project requires written permission
from the owner. Bundled third-party packages keep their own licences (React and the build tools
are MIT; the DM Sans and Fraunces font files are SIL OFL 1.1). The full statement is in
[LICENSE-NOTE.md](LICENSE-NOTE.md).
