# My Daily Planner — product datasheet

**Version:** 1.0.0
**Product name:** My Daily Planner
**Tagline:** A softer way to plan
**Live demo:** <https://site-ca068f547faa4a3596ff816c0634224e.freebuff.page/>

> **No login, no account, and no demo credentials are required.** Open the demo link and the
> planner starts immediately with an empty list in your own browser.

## What it is

A private, single-user daily planner delivered as a client-only React progressive web app. Tasks,
habits, focus sessions, notes, profile name and display preferences are stored in the browser's
`localStorage`; there is no backend, no database, no sign-in and no external API call.

## Individual target audience

One person managing their own day — students, freelancers and everyday users who want a calm,
private planner without creating an account. The interface and defaults are written for
English-speaking users in Bangladesh: en-GB date order ("Sunday, 8 November 2026") and a 12-hour
clock by default, both adjustable in Settings.

## Five headline features

1. **Habit streaks** — four daily habits (Reading, Exercise, Drink Water, Meditation) with
   seven-day dots, weekly counts, a current streak that continues from yesterday until a full day
   is missed, all-time best streaks and perfect-day tracking.
2. **Timestamp-safe focus timer** — a 25-minute session driven by an absolute end time, so a
   reload, background tab or device sleep is reconciled against the real clock instead of a
   ticking counter; completed sessions and minutes are recorded locally.
3. **Derived stats and achievements** — completion rate, focus sessions, best habit streak, a
   seven-day task chart, a category breakdown and profile milestones, all computed at render time
   from the stored records (no stored aggregates that can drift).
4. **Month calendar with task indicators** — a month grid showing a dot for every day that has
   tasks (filled emerald when all of that day's tasks are complete) plus the selected day's task
   list.
5. **Legacy-compatible JSON backup/restore** — export a `{ app, version: 2, exportedAt, tasks,
   notes }` envelope and import either that envelope or a bare legacy array of tasks; every task is
   validated, unknown or missing categories become "No category", and a confirmation is required
   before current data is replaced.

## Feature summary

| Area | Behaviour |
| --- | --- |
| Tasks | Create, edit, delete, complete; optional description, due date, due time, priority (High/Medium/Low) and category |
| Filtering | All / Today / Pending / Completed with live counts, category filter, search by title or description, sort by priority, due date or newest |
| Habits | Four fixed habits, per-day check-ins, seven-day dots, weekly count, current and best streak |
| Focus | 25-minute timer with Start, Pause, Resume, Reset, circular countdown, today's session and minute totals |
| Notes | Quick notes with a character limit and save/clear behaviour |
| Calendar | Month view with task dots, selected-day list, jump to today |
| Stats | Completion rate, focus totals, best habit streak, weekly chart, category breakdown |
| Profile | Initials avatar, display name, all-time metrics, weekly overview, milestones |
| Settings | Name save/cancel, light/dark theme, 12/24-hour clock, Sunday/Monday week start, confirmed reset |
| Backup | JSON export and validated import (v2 envelope or legacy array) |
| Navigation | Hash routes: `#home`, `#tasks`, `#timer`, `#stats`, `#profile`, `#calendar`, `#notes`, `#backup`, `#settings`, `#help` |

## PWA and offline behaviour

- Installable on HTTPS hosts through a web app manifest (standalone display, 192 px, 512 px and
  maskable 512 px icons) and an Apple touch icon.
- The build generates `sw.js` with a content-hash cache name and precaches the app shell (HTML, JS,
  CSS, fonts, manifest, icons and `offline.html`).
- Navigations are network-first with a cached-shell fallback; static assets are cache-first;
  `offline.html` is used when no shell is cached.
- Only same-origin GET requests are cached. The worker never reads or writes `localStorage` and
  never caches a third-party URL.
- The service worker is registered only in production builds, so development keeps a clean reload.
- An in-app Install button appears when the browser offers the native prompt, and shows
  "Add to Home Screen" instructions on iPhone and iPad.
- Data is unaffected by updates: installing or updating the app does not clear the planner.

## Data model (`localStorage`)

| Key | Contents |
| --- | --- |
| `my-daily-planner:v1` | `{ tasks, notes }` — tasks with `id`, `title`, `description`, `dueDate`, `dueTime`, `priority`, `category`, `completed`, `createdAt` |
| `my-daily-planner:theme` | `light` or `dark` |
| `my-daily-planner:habits:v1` | `{ completions: { reading: [...dates], exercise, water, meditation } }` |
| `my-daily-planner:focus:v1` | `{ sessions: [{ id, completedAt, minutes }], timer: { state, endAt \| remaining, duration, sessionId } }` |
| `my-daily-planner:profile` | `{ name }` |
| `my-daily-planner:preferences:v1` | `{ timeFormat: '12h' \| '24h', weekStartsOn: 0 \| 1 }` |

Task data remains readable from older versions: tasks without a category and backups in the legacy
bare-array format still import. Habit, focus, profile and preference data are deliberately excluded
from task backups.

## Technical facts

| Item | Value |
| --- | --- |
| Stack | React 19, Vite 7, plain CSS, no router or state library |
| Language | JavaScript + JSX |
| Node.js | `^20.19.0 \|\| >=22.12.0` |
| Build output | Static `dist/` served from a domain root (`index.html`, hashed JS/CSS, fonts, icons, manifest, `offline.html`, `sw.js`) |
| Unit tests | `npm test` (`node:test`, no extra dependency) |
| Browser checks | Optional Playwright scripts in `scripts/` (not app dependencies) |
| Runtime services | None — no server, database, environment variables or secrets |
| Licence | Proprietary, all rights reserved — see `LICENSE-NOTE.md` |

## Call to action

Open <https://site-ca068f547faa4a3596ff816c0634224e.freebuff.page/> and start adding tasks. No
sign-up step, no demo login and nothing to configure.
