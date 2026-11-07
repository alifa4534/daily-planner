# My Daily Planner

A simple, private daily task planner for students, freelancers and everyday users in Bangladesh.
All tasks and notes are stored in the browser with `localStorage` — no accounts, backend, or external APIs.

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

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build in dist/
npm run preview  # preview the production build (http://localhost:4173)
```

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

## Deploy

The app is a static Vite build, so it can be hosted anywhere:

```bash
npm ci
npm run build
```

Then upload the contents of `dist/` to a static host (Netlify, Cloudflare Pages, Vercel, GitHub Pages,
or any web server). No environment variables or backend are required. Service workers require
HTTPS on a real host (localhost is treated as secure). The manifest and service worker currently
use root-relative URLs, so deploy at a domain root unless you also update those paths. If you host
it under a sub-path, adjust the manifest `start_url`/`scope`/icon paths and the service worker
registration/scope alongside Vite's `base`.

## Tests (optional)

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
