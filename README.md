# My Daily Planner

A simple, private daily task planner for students, freelancers and everyday users in Bangladesh.
All tasks and notes are stored in the browser with `localStorage` — no accounts, backend, or external APIs.

## Features

- Time-aware greeting (morning, afternoon, evening, night) and full date that update while the app stays open
- Task totals, completed/remaining counts and a progress bar
- Add, edit, delete and complete tasks (title, optional description, due date/time, High/Medium/Low priority, optional category)
- Categories: Study, Work, Personal, Shopping, Other — with a category filter (including uncategorized legacy tasks)
- Search tasks by title or description, alongside the filter and category controls
- Filters: All, Today, Pending, Completed — with live counts
- Sort by priority, due date, or newest; overdue tasks are flagged
- Light and dark themes with the choice saved in this browser (light is the default)
- This week overview (Sunday–Saturday) and a quick notes area
- Friendly empty states, delete/clear-all confirmation dialogs, empty-title validation
- Search/category-aware empty states with a one-click reset
- Export a JSON backup and import one with validation
- Responsive light theme for desktop and mobile, keyboard-friendly dialogs

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build in dist/
npm run preview  # preview the production build
```

## Project structure

```
index.html
src/
  main.jsx                  # React entry point
  App.jsx                   # App state, dialogs, export/import flow
  styles.css                # Design tokens, layout, responsive styles
  components/
    StatsOverview.jsx       # Stat cards + progress bar
    TasksPanel.jsx          # Task list, filters, sort, empty states
    TaskCard.jsx            # Single task row
    TaskFormDialog.jsx      # Add/edit form with validation (incl. category)
    ThemeToggle.jsx         # Light/dark switch
    Modal.jsx               # Accessible modal + confirm dialog
    WeeklyOverview.jsx      # Sunday–Saturday week strip
    NotesPanel.jsx          # Quick notes (localStorage-backed)
    DataPanel.jsx           # Export / import controls
    Icons.jsx               # Inline SVG icons
  lib/
    date.js                 # Local-date helpers, greeting ranges, en-GB/Bangladesh-friendly formatting
    tasks.js                # Storage schema, categories, task normalization, search/filter/sort, import validation
    theme.js                # Theme preference and applying data-theme
scripts/e2e.mjs             # Optional Playwright smoke test for the core flows
```

## Data

State is saved under the unchanged `my-daily-planner:v1` localStorage key as `{ tasks, notes }`.
Each task may also carry `category` (`study`, `work`, `personal`, `shopping`, `other`, or empty for
none). Old tasks and old backups without a category keep working and appear under "No category"
in the category filter.

The theme preference is stored separately under `my-daily-planner:theme` (`light` or `dark`) so
existing planner data is untouched. If the key is missing, the app starts in light mode.

Backups are JSON: `{ app, version: 2, exportedAt, tasks, notes }`. Import accepts that format or a
bare array of tasks, validates every task, and asks before replacing current data. The `category`
field is optional and unknown values are treated as no category.

## Deploy

The app is a static Vite build, so it can be hosted anywhere:

```bash
npm ci
npm run build
```

Then upload the contents of `dist/` to a static host (Netlify, Cloudflare Pages, Vercel, GitHub Pages,
or any web server). No environment variables or backend are required. If you host it under a
sub-path (for example GitHub Pages project sites), set `base` in `vite.config.js` to that path
and rebuild.

## Tests (optional)

The smoke test drives a real browser through add/edit/delete/complete, filters, search, category
filtering, light/dark theme persistence, greeting time windows, refresh persistence, export/import
(including legacy tasks without categories), and the mobile layout. It needs Playwright, which is
not an app dependency:

```bash
npm install --no-save playwright
npx playwright install chromium
npm run dev
node scripts/e2e.mjs
```

Screenshots and the report are written to `artifacts/` after the run.
