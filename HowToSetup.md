# How to set up My Daily Planner

A complete, clean-machine guide to installing, running, building and deploying My Daily Planner.

My Daily Planner is a private, single-user daily planner: tasks, habits, a focus timer, quick
notes, a calendar, statistics and a profile. Everything is stored in the browser's `localStorage`.
There is no backend, no database, no authentication service, no environment variables and no
external API calls.

---

## 1. Requirements

| Requirement | Value |
| --- | --- |
| Node.js | `^20.19.0 \|\| >=22.12.0` |
| npm | Bundled with Node.js (any recent npm 9+ works; this guide was run with npm 11.20.0) |
| Disk | ~120 MB after `node_modules`; the finished build is under 1 MB |
| Browser | A current Chromium, Firefox or Safari build (the PWA install prompt is Chrome/Edge only) |

The Node range above is the `engines` requirement declared by the project's build tooling
(`vite@7` and `@vitejs/plugin-react@5`). It is the minimum the toolchain itself accepts.

**What was actually verified:** the clean-machine build in this guide was performed on
**Node 26.13.0 / npm 11.20.0**. Node 20.19 and Node 22.12 were *not* exercised, so treat the lower
bounds as the declared requirement rather than a tested configuration.

Check your versions:

```bash
node -v
npm -v
```

No other global tool is required. No Playwright, database or Docker installation is needed to run
the app.

---

## 2. Get the source

Clone the repository:

```bash
git clone https://github.com/alifa4534/daily-planner.git
cd daily-planner
```

Or download the source archive and extract it, then `cd` into the extracted folder. The repository
contains only source: 64 tracked files, ~0.6 MB, with no `node_modules/`, `dist/` or other build
output.

Expected top-level layout:

```
index.html            # Vite HTML entry
package.json          # scripts + dependencies
package-lock.json     # exact dependency versions (lockfileVersion 3)
vite.config.js        # Vite config + service-worker build plugin
public/               # manifest, icons, offline.html (copied to dist as-is)
pwa/sw.js             # service-worker template; the build injects the precache list
src/                  # React application source
scripts/              # optional Playwright test/utility scripts (not app dependencies)
tests/                # node:test unit tests for the pure logic (npm test)
docs/                 # product datasheet and screenshots used by the README
README.md             # product documentation
HowToSetup.md         # this file
CHANGELOG.md          # release history (starts at 1.0.0)
LICENSE-NOTE.md       # proprietary licence position and third-party licences
AGENTS.md, CLAUDE.md  # guidance for AI coding agents
```

---

## 3. Install dependencies

```bash
npm ci
```

Use `npm ci` for a reproducible install: it installs exactly the versions recorded in
`package-lock.json`, which is how the verified build was produced.

`npm install` also works, but it can resolve newer minor/patch versions within the ranges declared
in `package.json`, which changes the generated asset file names (the content hashes in `dist/`).

A successful install prints something like `added 67 packages` and creates `node_modules/`.

---

## 4. Run in development

```bash
npm run dev
```

- Opens Vite's dev server on **http://localhost:3000**.
- The server binds to `0.0.0.0` on port 3000, as configured in `vite.config.js`, so it is also
  reachable from other devices on your network at `http://<your-ip>:3000`.
- Hot module reload is active.
- The service worker is **deliberately not registered** in development (registration is gated on a
  production build), so cached responses never interfere with hot reload. Do not expect offline
  behaviour or the Install button while running `npm run dev`.

Stop the server with `Ctrl+C`.

---

## 5. Build for production

```bash
npm run build
```

This produces a static site in `dist/`:

```
dist/index.html
dist/assets/index-<hash>.js         # ~316 kB
dist/assets/index-<hash>.css        # ~64 kB
dist/assets/*.woff, *.woff2         # self-hosted DM Sans + Fraunces fonts
dist/manifest.webmanifest
dist/sw.js                          # generated from pwa/sw.js at build time
dist/offline.html
dist/icons/                         # 192, 512, maskable and Apple touch icons
```

`npm run build` also runs a small plugin defined in `vite.config.js` that:

1. lists every emitted file,
2. computes a SHA-256 build version over the template and the output files,
3. replaces `__BUILD_VERSION__` and `__PRECACHE__` in `pwa/sw.js`,
4. writes the finished worker to `dist/sw.js`.

The build takes a few seconds and prints `✓ built in ~2s` with `72 modules transformed`.

Verified build output (JavaScript `316,455` bytes, CSS `64,407` bytes):

```
141f9ab60a2908231fbe38ef5e8e020c5dca71590c254e914e02c7ec0f68c68b  dist/assets/index-CWohqVs6.js
cb3978eb620041c37dc24a4681338275bd5206bf7bdbf93384d9c067bd4aa2c1  dist/assets/index-CBj6LxIG.css
```

If you change application source, these hashes change as well — that is expected.

---

## 6. Preview the production build locally

```bash
npm run preview
```

- Serves the contents of `dist/` on **http://localhost:4173** using Vite's preview server.
- This is the local way to check production behaviour, including the service worker, the manifest
  and offline reloads. `localhost` counts as a secure context, so the service worker runs.
- It is not a production web server and not a deployment.

To pin the port (as the optional PWA test script expects):

```bash
npm run preview -- --port 4173 --strictPort
```

---

## 7. There is no `npm start`

`package.json` defines exactly three scripts — `dev`, `build` and `preview`. There is no `start`
script, and none is needed:

- In development, use `npm run dev`.
- To check a production build locally, use `npm run preview`.
- In production, host the generated `dist/` directory on a static web server (see §10).

Running `npm start` will fail with `npm error Missing script: "start"`.

---

## 8. Serving the generated `dist/` directory

`dist/` is a plain static site: HTML, JS, CSS, fonts, icons, a manifest, an offline page and a
service worker. Any static file server can host it. It must be served **over HTTP(S) at a URL** —
opening `dist/index.html` directly from the filesystem (`file://`) will not work, because the app
loads ES modules and the manifest over HTTP.

Minimal local check with a static server:

```bash
npm run build
npm run preview          # or any static file server pointed at dist/
```

Things the static server must do:

- Serve files from the **domain root** by default. The manifest and service worker use
  root-relative paths (`/manifest.webmanifest`, `/icons/...`, `/assets/...`).
- Send the usual MIME types: `.html` → `text/html`, `.js` → `text/javascript`,
  `.css` → `text/css`, `.webmanifest` → `application/manifest+json`, `.woff2` → `font/woff2`.
- **No SPA rewrite or 404 fallback rules are required.** View navigation uses the URL hash
  (`#tasks`, `#calendar`, …), so there are no server-side routes to rewrite.

---

## 9. What the app needs at runtime (and what it does not)

| Item | Status |
| --- | --- |
| Backend / API server | **Not required** |
| Database (SQL, document, cloud) | **Not required** — 0 tables |
| Authentication / user accounts | **Not required** — single local user |
| Environment variables / `.env` | **Not required** — none are read |
| External APIs, CDNs, analytics | **Not required** — fonts are bundled and self-hosted |
| Server-side rendering | **Not required** — static output only |
| HTTPS | **Required in production** for the service worker (localhost is exempt) |

### Data persistence

All user data lives in the browser's `localStorage`, per browser profile and per origin. Keys:

| Key | Contents |
| --- | --- |
| `my-daily-planner:v1` | `{ tasks, notes }` — the planner data |
| `my-daily-planner:theme` | `light` or `dark` |
| `my-daily-planner:habits:v1` | habit check-in dates |
| `my-daily-planner:focus:v1` | completed focus sessions + current timer state |
| `my-daily-planner:profile` | display name |
| `my-daily-planner:preferences:v1` | `timeFormat` (`12h`/`24h`) and `weekStartsOn` (`0`/`1`) |

Consequences to plan for:

- There is **no cloud sync, no account and no server backup**. Data does not follow the user to
  another browser, device or origin, and is lost if site data is cleared.
- Everything is scoped to the exact origin. Moving from `http://localhost:4173` to
  `https://example.com` is a different storage area with empty data.
- The app provides **Export data / Import data** (JSON backup, `{ app, version: 2, ... }` or a bare
  array of tasks) for moving data between browsers or origins.
- `localStorage` is a few megabytes per origin and clearing site data also clears the offline
  cache.

### PWA and offline behaviour

- The production build ships a manifest, icons and a service worker, so the app is installable from
  Chrome/Edge (native prompt) and addable to the Home Screen on iPhone/iPad via Safari's Share menu.
- The worker precaches the app shell and serves navigations network-first with a cached-shell
  fallback; static assets are cache-first; `dist/offline.html` is the last-resort fallback.
- Every build with different output produces a new cache name, calls `skipWaiting()` and removes old
  `my-daily-planner-*` caches.
- Service workers require a **secure context**: HTTPS on a real host, or `localhost` during
  development. Serving over plain HTTP on a LAN IP will not register the worker (the app still
  works, but without offline support or install).
- The worker never reads or writes `localStorage`; it only caches same-origin GET responses.

---

## 10. Production deployment model

The deployment model is: **build once, then serve static files over HTTPS**. There is no server
process to start, no database to migrate and no secrets to configure.

Two deployment routes are supported. Both use the same build artifact and neither requires changes
to application code. No provider-specific configuration files (Docker, nginx, Netlify, Vercel,
Wrangler, CI) are included in the repository, and no provider-specific setup has been tested for
this project — the steps below are the generic, reproducible procedure.

### Route 1 — Managed static hosting

Examples of the category: Cloudflare Pages, Netlify, Vercel, GitHub Pages, or any equivalent static
host. These platforms build and serve static output for you.

1. Install and build from a clean checkout:

   ```bash
   npm ci
   npm run build
   ```

2. Deploy the generated **`dist/`** directory to the provider (upload it, or point the provider at
   the repository with build command `npm run build` and output directory `dist`).
3. Serve the site over **HTTPS**.
4. Publish at the **domain root**, not a sub-path, because the manifest and service worker use
   root-relative URLs.
5. No environment variables, build secrets, runtime, functions or database add-ons are needed.

Notes that follow from the project, not from any provider:

- No SPA rewrite / catch-all redirect is needed (navigation is hash-based).
- `sw.js` must be served from the site root so its scope covers the app.
- Some hosts rewrite `/index.html` to `/`; the generated precache list already points at `/`, so
  this works either way.

### Route 2 — Self-hosted static web server

Examples of the category: nginx or Apache on a VPS, or any static file server on a machine you
control.

1. Install and build on the build machine (or on the server):

   ```bash
   npm ci
   npm run build
   ```

2. Copy the **contents of `dist/`** to the web server's document root, for example:

   ```bash
   sudo mkdir -p /var/www/my-daily-planner
   sudo cp -r dist/. /var/www/my-daily-planner/
   ```

3. Serve that directory with nginx, Apache or another static web server, with the document root
   pointing at the folder you copied into.
4. Enable **HTTPS** (for example with a certificate from Let's Encrypt) and redirect HTTP to HTTPS.
   Without HTTPS the service worker will not register.
5. Make sure `.webmanifest`, `.js`, `.css`, `.woff2` and `.png` are served with standard MIME types,
   and that `sw.js` and `manifest.webmanifest` are reachable at the site root.
6. To release an update, rebuild and copy the new `dist/` over the old one. Do not delete the old
   files before the copy completes; the new worker removes obsolete caches itself.

Verification after either route (replace the host):

```bash
curl -sI https://your-domain.example/                 | head -1   # 200
curl -sI https://your-domain.example/sw.js             | head -1   # 200
curl -sI https://your-domain.example/manifest.webmanifest | head -1  # 200
curl -sI https://your-domain.example/offline.html      | head -1   # 200
```

Then open the site in a browser: the app should load, the console should be free of errors, a hard
reload should still work, and DevTools → Application → Service Workers should show an activated
worker with the app shell in Cache Storage.

### Sub-path hosting

Hosting under a sub-path (for example `https://example.com/planner/`) is **not** supported by the
current build without code changes. The manifest `start_url`/`scope`/icon paths and the service
worker registration/scope are root-relative. Supporting a sub-path would require changing those
paths together with Vite's `base` — treat that as a code change, not a configuration step.

---

## 11. Troubleshooting

**`npm error Missing script: "start"`**
There is no `start` script. Use `npm run dev` for development, `npm run preview` to check a
production build, or serve `dist/` from a static server.

**`npm ci` fails with "can only install with an existing package-lock.json"**
Run it from the repository root where `package-lock.json` lives. Do not delete the lockfile.

**`npm ci` fails with `EBUSY` / `EEXIST` on Windows**
Close editors, terminals and file watchers that hold files in `node_modules`, then remove the folder
(`rm -rf node_modules`) and run `npm ci` again.

**Install prints `1 package has install scripts not yet covered by allowScripts`**
npm reports this for `esbuild`'s postinstall step. The build works regardless; only revisit it if
the build itself fails with a missing esbuild binary — then run `npm install` again or approve the
script with `npm install-scripts approve esbuild`.

**`npm run dev` prints "Port 3000 is in use, trying another one..."**
Something else is already on port 3000. Without `strictPort`, Vite simply moves to the next free
port, so check the URL it prints. To choose the port explicitly, run
`npm run dev -- --port 3001`; if you prefer a hard failure instead, add `--strictPort`, which
reports `Port 3000 is already in use`.

**A Vite/Node error mentions an unsupported engine version**
Your Node.js is older than the required `^20.19.0 || >=22.12.0`. Upgrade Node (for example with
`nvm install 22 && nvm use 22`) and reinstall with `npm ci`.

**The app loads but the Install button never appears / no service worker is registered**
Expected in `npm run dev` (registration is production-only). For a real deployment, confirm the site
is served over HTTPS and that `/sw.js` returns 200 with JavaScript content type.

**An old version keeps appearing after a deploy**
The worker updates on load and when the app becomes visible; close and reopen the app, or hard
reload once. Confirm the new `dist/sw.js` actually replaced the old one on the server. Clearing
site data also clears the caches (and the planner data — export a backup first).

**Data disappeared after changing the URL**
`localStorage` is per origin. `http://localhost:4173`, `http://192.168.x.x:4173` and
`https://your-domain` are separate storage areas. Use Export/Import to move data deliberately.

**Offline mode shows `offline.html` instead of the app**
The shell was not precached on the first visit, or the cache was cleared. Visit the app once online,
confirm the service worker is activated, then reload offline.

**Assets 404 (blank page) on a static host**
The site is probably being served from a sub-path while the build uses root-relative URLs. Serve at
the domain root, or make the sub-path code change described in §10.

---

## 12. Verification checklist

Run these after setup, after a build, and after any deployment.

```bash
# 1. Toolchain
node -v                      # ^20.19.0 || >=22.12.0
npm -v

# 2. Reproducible install
npm ci                       # exit 0

# 3. Production build
npm run build                # exit 0, "72 modules transformed", dist/ created

# 4. Expected output files
ls dist                      # index.html assets icons manifest.webmanifest offline.html sw.js
ls dist/icons                # apple-touch-icon.png icon-192.png icon-512.png icon-maskable-512.png

# 5. Service worker was generated, not copied as a template
grep -c '__BUILD_VERSION__\|__PRECACHE__' dist/sw.js    # must be 0
grep -o 'my-daily-planner-[a-z0-9]*' dist/sw.js | head  # cache name with build version

# 6. Asset hashes (unchanged source)
sha256sum dist/assets/index-*.js dist/assets/index-*.css
# 141f9ab60a2908231fbe38ef5e8e020c5dca71590c254e914e02c7ec0f68c68b  (JS, 316,455 bytes)
# cb3978eb620041c37dc24a4681338275bd5206bf7bdbf93384d9c067bd4aa2c1  (CSS, 64,407 bytes)

# 7. Unit tests pass (no extra install needed)
npm test                     # node --test tests/ → all tests pass

# 8. Production preview responds
npm run preview -- --port 4173 --strictPort &
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4173/                    # 200
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4173/sw.js               # 200
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4173/manifest.webmanifest # 200
```

Manual checks in the browser:

- [ ] App loads at `/` with no console errors.
- [ ] All five tabs (Home, Tasks, Timer, Stats, Profile) and the hamburger menu items
      (Dashboard, All Tasks, Calendar, Quick Notes, Progress Overview, Backup & Restore, Settings,
      Help & Support) open without errors.
- [ ] Adding a task, reloading the page, and seeing it still there (localStorage persistence).
- [ ] Export data produces a JSON file; Import data restores it.
- [ ] DevTools → Application → Service Workers shows an activated worker; Cache Storage contains
      the app shell.
- [ ] Reloading with the network offline still serves the app.
- [ ] The layout is usable at a narrow (390 px) width without horizontal overflow.

Optional automated checks (they need Playwright, which is deliberately not an app dependency):

```bash
npm install --no-save playwright
npx playwright install chromium

npm run dev
node scripts/e2e.mjs          # writes screenshots/report to artifacts/ (git-ignored)

npm run build
npm run preview -- --port 4173 --strictPort
node scripts/pwa.mjs          # in another terminal, from the project root
```

Icon regeneration (only if you change the icon design):

```bash
node scripts/generate-icons.mjs
```

---

## 13. Unit tests

`npm test` runs Node's built-in test runner over `tests/`. No test framework is installed and
nothing is stubbed out — the tests import the real modules from `src/lib/`.

```bash
npm test        # node --test tests/
```

| File | Covers |
| --- | --- |
| `tests/tasks.test.js` | Category normalisation, task normalisation, `parseImport` (version 2 envelope, legacy bare array, unknown category, invalid task rejection, oversized backups), `buildExport`, `countByFilter`, `selectTasks` filters and sorting |
| `tests/habits.test.js` | Check-in toggling, `habitStreak` (including the yesterday-continuation rule), `habitBestStreak`, `habitWeekCount`, totals and perfect days |
| `tests/date.test.js` | `toISODate`/`parseISODate` round trips and invalid dates, time validation and 12/24-hour formatting, week boundaries, relative due dates, greeting boundaries and overdue detection |

These run on Node alone, in a clean checkout, with no network access and no browser.

---

## 14. Branding

The product name appears in a few fixed places. Change all of them together so the app, the
installed icon and the browser tab agree:

| What | Where |
| --- | --- |
| Browser tab title | `index.html` → `<title>My Daily Planner</title>` |
| iOS home-screen name | `index.html` → `<meta name="apple-mobile-web-app-title">` |
| Installed app name | `public/manifest.webmanifest` → `name`, `short_name`, `description` |
| Sidebar and drawer branding | `src/components/AppSidebar.jsx`, `src/components/Drawer.jsx` (the visible product name and tagline) |
| Icon artwork | `scripts/generate-icons.mjs` (one SVG design) → `node scripts/generate-icons.mjs` rewrites `public/icons/*.png` |
| Brand and surface colours | `src/styles/base.css` design tokens (`--brand`, `--brand-deep`, `--brand-mid`, `--surface`, `--bg`); dark mode values live in the same file under `[data-theme='dark']` |
| Theme colour for the browser and the installed app | `public/manifest.webmanifest` → `theme_color` and `background_color`; `index.html` → `<meta name="theme-color">` and the `theme-color` fallbacks |

`theme_color` and `background_color` are shipped as-is from `public/`, so they are not derived from
the CSS tokens — update both files when the palette changes. After any change to `index.html`,
`public/` or the styles, run `npm run build` and refresh the hashes in section 12, because the
asset filenames and the service-worker cache name change.

---

## 15. Reference

- Live demo: <https://site-ca068f547faa4a3596ff816c0634224e.freebuff.page/>
- Product documentation: [README.md](README.md)
- Agent guidance: [AGENTS.md](AGENTS.md), [CLAUDE.md](CLAUDE.md)
