# Changelog

All notable changes to My Daily Planner are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[semantic versioning](https://semver.org/spec/v2.0.0.html). The version below matches
`version` in `package.json`.

## [1.0.0] - 2026-11-08

First complete release of My Daily Planner as a client-only React PWA.

### Added

- Task management: create, edit, delete and complete tasks with an optional description, due date,
  due time, High/Medium/Low priority and an optional category (Study, Work, Personal, Shopping,
  Other).
- Task views: All / Today / Pending / Completed filters with live counts, category filtering
  (including "No category" for legacy tasks), title and description search, and sorting by
  priority, due date or newest. Overdue tasks are flagged.
- Habit tracker for Reading, Exercise, Drink Water and Meditation, with seven-day dots, weekly
  counts, current streaks, best streaks and perfect-day tracking.
- 25-minute focus timer with Start, Pause, Resume and Reset, a circular countdown, session and
  minute totals, and absolute end-time persistence so reloads, background tabs and device sleep do
  not lose time.
- Statistics and achievements derived at render time from stored records: completion rate, focus
  sessions, best habit streak, a weekly task chart, a category breakdown and profile milestones.
- Month calendar with task dots, a selected-day task list and a "jump to today" shortcut.
- Quick notes with save/clear behaviour, validation and friendly empty states.
- JSON backup and restore: export the version 2 envelope and import either that envelope or a bare
  legacy task array, with per-task validation and a confirmation before data is replaced.
- Settings for display name (explicit save/cancel), light/dark theme, 12/24-hour time and
  Sunday/Monday week start, plus a confirmed reset that leaves planner data untouched.
- Installable PWA: web app manifest, 192/512/maskable icons, an Apple touch icon, a service worker
  generated at build time with a content-hash cache name, precaching, an `offline.html` fallback and
  an in-app install button with iPhone instructions.
- Responsive app shell: fixed mobile tab bar with safe-area support, a desktop sidebar and drawer
  navigation using the same visual language.
- Keyboard-operable dialogs with focus handling, `aria-*` labels on icon buttons, visible focus and
  `prefers-reduced-motion` support.

### Changed

- Visual theme moved to a clean White + Emerald productivity palette: `#F8FAF9` page background,
  white surfaces, emerald brand colours and soft-emerald selected states, with accessible emerald
  text tones and semantic colours for success, warning and danger.
- Dark mode keeps its structure and now uses emerald accents and softened tinted cards.
- Navigation, filter tabs, segmented controls, calendar selection, progress bars and chart fills
  were restyled to match the new palette.
- The narrow-phone layout below 360 px was tightened so the task filter row and category select no
  longer clip at 320 px.

### Fixed

- Focus timer state survives reloads and device sleep by reconciling against an absolute end time
  instead of a ticking counter.
- Imported backups with missing or unknown categories are accepted and shown as "No category"
  instead of being rejected.

### Documentation

- `README.md` documents the product, the target audience, the shipped features, the data model, the
  deploy routes and the optional browser checks.
- `HowToSetup.md` is the clean-machine setup, build, hosting and troubleshooting guide, including
  the branding notes for renaming the app and regenerating icons.
- `docs/datasheet.md` is the one-page product datasheet, and `docs/screenshots/` holds the current
  desktop screenshots referenced from the README.
- `AGENTS.md` and `CLAUDE.md` describe the repository contracts for coding agents.
- `LICENSE-NOTE.md` records the proprietary licence position and third-party licences.

### Tests

- Added `node:test` unit tests for the pure logic: task import/validation, filters and sorting,
  habit streaks and weekly counts, and date, formatting and due-date helpers. Run them with
  `npm test`.

### Notes

- No backend, accounts, analytics or external network calls. All data stays in the browser's
  `localStorage`, and the storage keys are unchanged from the first release.
