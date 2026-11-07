import { chromium, devices } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const BASE = 'http://127.0.0.1:4173'
const ORIGIN = new URL(BASE).origin
const ART = path.resolve('artifacts')
fs.mkdirSync(ART, { recursive: true })

const problems = []
const checks = []
function check(name, condition, extra = '') {
  if (condition) checks.push(`PASS ${name}`)
  else problems.push(`FAIL ${name}${extra ? ` — ${extra}` : ''}`)
}

function pngSize(file) {
  const bytes = fs.readFileSync(file)
  const isPng = bytes.subarray(1, 4).toString('ascii') === 'PNG'
  return { isPng, width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1280, height: 960 },
  acceptDownloads: true,
})
const page = await context.newPage()
const consoleIssues = []
const requestOrigins = new Set()

page.on('console', (msg) => {
  if (msg.type() === 'error' || /Warning:/i.test(msg.text())) {
    const detail = `CONSOLE ${msg.type()}: ${msg.text()}`
    consoleIssues.push(detail)
    problems.push(detail)
  }
})
page.on('pageerror', (err) => {
  consoleIssues.push(`PAGEERROR: ${err.message}`)
  problems.push(`PAGEERROR: ${err.message}`)
})
page.on('request', (request) => {
  try {
    requestOrigins.add(new URL(request.url()).origin)
  } catch {
    // Ignore non-URL requests such as data: images.
  }
})

// --- Manifest, metadata, and icons -----------------------------------------

const manifestResponse = await page.request.get(`${BASE}/manifest.webmanifest`)
check('Manifest is served', manifestResponse.ok(), `${manifestResponse.status()}`)
const manifest = await manifestResponse.json()

check('Manifest name is My Daily Planner', manifest.name === 'My Daily Planner')
check('Manifest short name is Daily Planner', manifest.short_name === 'Daily Planner')
check('Manifest has a description', typeof manifest.description === 'string' && manifest.description.length > 20)
check('Manifest display mode is standalone', manifest.display === 'standalone')
check('Manifest start URL is the app root', new URL(manifest.start_url, BASE).href === `${BASE}/`)
check('Manifest theme and background colors are set', /^#[0-9a-f]{6}$/i.test(manifest.theme_color) && /^#[0-9a-f]{6}$/i.test(manifest.background_color))
check('Manifest declares 192px and 512px icons', [192, 512].every((size) => manifest.icons?.some((icon) => icon.sizes === `${size}x${size}`)))

const iconFiles = {
  '/icons/icon-192.png': { file: 'public/icons/icon-192.png', size: 192 },
  '/icons/icon-512.png': { file: 'public/icons/icon-512.png', size: 512 },
  '/icons/icon-maskable-512.png': { file: 'public/icons/icon-maskable-512.png', size: 512 },
  '/icons/apple-touch-icon.png': { file: 'public/icons/apple-touch-icon.png', size: 180 },
}
for (const [urlPath, expected] of Object.entries(iconFiles)) {
  const response = await page.request.get(`${BASE}${urlPath}`)
  const bytes = await response.body()
  const declared = manifest.icons?.find((icon) => icon.src === urlPath)
  const png = pngSize(expected.file)
  check(
    `${urlPath} is a valid ${expected.size}px PNG`,
    response.ok() &&
      response.headers()['content-type']?.includes('image/png') &&
      png.isPng &&
      png.width === expected.size &&
      png.height === expected.size &&
      bytes.length === fs.statSync(expected.file).size &&
      (!declared || declared.sizes === `${expected.size}x${expected.size}`),
  )
}

await page.goto(BASE, { waitUntil: 'networkidle' })
check('HTML links the manifest', (await page.locator('link[rel="manifest"]').getAttribute('href')) === '/manifest.webmanifest')
check('HTML links the Apple touch icon', (await page.locator('link[rel="apple-touch-icon"]').getAttribute('href')) === '/icons/apple-touch-icon.png')
check('HTML declares standalone-capable mobile metadata', (await page.locator('meta[name="apple-mobile-web-app-capable"]').getAttribute('content')) === 'yes')

// --- Service worker registration + installability ---------------------------

const swReady = await page.evaluate(async () => {
  if (!('serviceWorker' in navigator)) return { supported: false }
  try {
    const registration = await navigator.serviceWorker.ready
    return {
      supported: true,
      scope: registration.scope,
      scriptURL: registration.active?.scriptURL ?? '',
      state: registration.active?.state ?? '',
    }
  } catch (error) {
    return { supported: true, error: String(error) }
  }
})
check('Service worker is supported and activates', swReady.supported && swReady.state === 'activated', JSON.stringify(swReady))
check('Service worker is scoped to the app root', swReady.scope === `${BASE}/`, swReady.scope)
check('Service worker script is /sw.js', swReady.scriptURL === `${BASE}/sw.js`, swReady.scriptURL)

await page.reload({ waitUntil: 'networkidle' })
await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, null, { timeout: 10000 })
check('Page is controlled by the service worker', await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))

const cacheState = await page.evaluate(async () => {
  const names = await caches.keys()
  const appCaches = names.filter((name) => name.startsWith('my-daily-planner-'))
  const details = {}
  for (const name of appCaches) {
    const cache = await caches.open(name)
    details[name] = (await cache.keys()).map((request) => new URL(request.url).pathname).sort()
  }
  return { names, appCaches, details }
})
check('A versioned app cache exists', cacheState.appCaches.length === 1, JSON.stringify(cacheState.appCaches))
const cachedPaths = Object.values(cacheState.details).flat()
check(
  'App shell, icons, manifest, and offline page are precached',
  ['/', '/offline.html', '/manifest.webmanifest', ...Object.keys(iconFiles)].every((file) =>
    cachedPaths.includes(file),
  ) &&
    cachedPaths.some((file) => file.startsWith('/assets/') && file.endsWith('.js')) &&
    cachedPaths.some((file) => file.startsWith('/assets/') && file.endsWith('.css')),
  JSON.stringify(cachedPaths),
)

const cdp = await context.newCDPSession(page)
let manifestDebug = null
try {
  manifestDebug = await cdp.send('Page.getAppManifest')
  check(
    'Chrome recognizes the manifest',
    manifestDebug.url?.endsWith('/manifest.webmanifest') && !manifestDebug.errors?.length,
    JSON.stringify(manifestDebug.errors),
  )
} catch (error) {
  problems.push(`MANIFEST DEBUG: ${error.message}`)
}

let installabilityErrors = null
try {
  const result = await cdp.send('Page.getInstallabilityErrors')
  installabilityErrors = result.installabilityErrors ?? []
  check(
    'Chrome reports no installability errors',
    installabilityErrors.length === 0,
    JSON.stringify(installabilityErrors),
  )
  console.log('INSTALLABILITY', JSON.stringify(installabilityErrors))
} catch (error) {
  console.log('INSTALLABILITY API unavailable:', error.message)
}

// --- Install button (native prompt) ----------------------------------------

await page.evaluate(() => {
  window.__pwaInstallPromptCalls = 0
  const event = new Event('beforeinstallprompt')
  event.prompt = async () => {
    window.__pwaInstallPromptCalls += 1
  }
  Object.defineProperty(event, 'userChoice', {
    value: Promise.resolve({ outcome: 'accepted', platform: 'web' }),
  })
  window.dispatchEvent(event)
})

const installButton = page.getByRole('button', { name: 'Install app' })
await installButton.waitFor({ state: 'visible', timeout: 5000 })
check('Install button appears when the browser offers a prompt', await installButton.isVisible())
await page.screenshot({ path: path.join(ART, 'pwa-install-button.png'), clip: { x: 0, y: 0, width: 1280, height: 130 } })
await installButton.click()
await page.waitForFunction(() => window.__pwaInstallPromptCalls === 1, null, { timeout: 5000 })
check('Install button opens the native install prompt', true)
await page.waitForTimeout(200)
check('Install button hides after the prompt is accepted', (await page.getByRole('button', { name: 'Install app' }).count()) === 0)

// Seed one task and a note through the UI, then confirm localStorage ownership.
await page.getByRole('button', { name: 'Add task', exact: true }).click()
const taskDialog = page.getByRole('dialog')
await taskDialog.getByLabel(/Task title/).fill('PWA offline task')
await taskDialog.getByRole('button', { name: 'Add task' }).click()
await page.locator('.sidebar-link', { hasText: 'Quick Notes' }).click()
await page.locator('#quick-notes').fill('Saved in local storage, not the service worker.')
check('Task data is written to localStorage', (await page.evaluate(() => localStorage.getItem('my-daily-planner:v1')))?.includes('PWA offline task'))
check('Notes are written to localStorage', (await page.evaluate(() => localStorage.getItem('my-daily-planner:v1')))?.includes('Saved in local storage'))
const dataBeforeOffline = await page.evaluate(() => localStorage.getItem('my-daily-planner:v1'))

// --- Offline behavior -------------------------------------------------------

await context.setOffline(true)
let offlineReloadError = ''
try {
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 15000 })
  await page.locator('.brand-name').waitFor({ state: 'visible', timeout: 10000 })
} catch (error) {
  offlineReloadError = error.message
}
check('App shell loads from cache while offline', !offlineReloadError, offlineReloadError)
check('Offline notes route restored', (await page.locator('#quick-notes').inputValue().catch(() => '')) === 'Saved in local storage, not the service worker.')
await page.locator('.sidebar-link', { hasText: 'Home' }).click()
await page.waitForTimeout(100)
check('Offline app shows the saved task', await page.getByText('PWA offline task', { exact: true }).isVisible().catch(() => false))

await page.getByRole('button', { name: 'Add task', exact: true }).click()
const offlineDialog = page.getByRole('dialog')
await offlineDialog.getByLabel(/Task title/).fill('Added while offline')
await offlineDialog.getByRole('button', { name: 'Add task' }).click()
check('Tasks can be added while offline', await page.getByText('Added while offline', { exact: true }).isVisible())

await page.reload({ waitUntil: 'domcontentloaded', timeout: 15000 })
await page.locator('.brand-name').waitFor({ state: 'visible', timeout: 10000 })
check('Offline additions survive an offline reload', await page.getByText('Added while offline', { exact: true }).isVisible())
check(
  'localStorage data is unchanged by service worker caching',
  (await page.evaluate(() => localStorage.getItem('my-daily-planner:v1')))?.includes('Added while offline'),
)

await page.goto(`${BASE}/offline-navigation-test`, { waitUntil: 'domcontentloaded', timeout: 15000 })
check('Offline deep links fall back to the app shell', await page.locator('.brand-name').isVisible())

await page.evaluate(async () => {
  const names = await caches.keys()
  for (const name of names.filter((key) => key.startsWith('my-daily-planner-'))) {
    const cache = await caches.open(name)
    await cache.delete('/')
  }
})
await page.goto(`${BASE}/offline-page-fallback`, { waitUntil: 'domcontentloaded', timeout: 15000 })
check('offline.html is shown when the app shell is unavailable', await page.getByText('You’re offline', { exact: true }).isVisible().catch(async () => page.getByText("You're offline", { exact: true }).isVisible().catch(() => false)))
await page.screenshot({ path: path.join(ART, 'pwa-offline-fallback.png'), fullPage: true })

await context.setOffline(false)
await page.goto(BASE, { waitUntil: 'networkidle' })
check('Online access recovers after the offline fallback', await page.locator('.brand-name').isVisible())
check('Tasks survive the entire offline cycle', await page.getByText('PWA offline task', { exact: true }).isVisible())
await page.locator('.sidebar-link', { hasText: 'Quick Notes' }).click()
check('Notes survive the entire offline cycle', (await page.locator('#quick-notes').inputValue()) === 'Saved in local storage, not the service worker.')

// --- Worker lifecycle: force a new registration and verify stale cleanup -----

const lifecycle = await page.evaluate(async () => {
  const staleName = 'my-daily-planner-stale-lifecycle-test'
  const stale = await caches.open(staleName)
  await stale.put('/stale.txt', new Response('stale'))
  const before = await caches.keys()
  const data = localStorage.getItem('my-daily-planner:v1')

  const registration = await navigator.serviceWorker.register('/sw.js?lifecycle-test=1', {
    scope: '/',
    updateViaCache: 'none',
  })
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (
      registration.active?.scriptURL.includes('lifecycle-test') &&
      registration.active.state === 'activated'
    ) {
      break
    }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  // Cache cleanup runs inside activate; give its waitUntil promise time to finish.
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const keys = await caches.keys()
    if (!keys.includes(staleName)) break
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  return {
    before,
    after: await caches.keys(),
    activeURL: registration.active?.scriptURL ?? '',
    activeState: registration.active?.state ?? '',
    dataAfter: localStorage.getItem('my-daily-planner:v1'),
    dataBefore: data,
  }
})
check(
  'New worker activates during an update',
  lifecycle.activeURL.includes('lifecycle-test') && lifecycle.activeState === 'activated',
  JSON.stringify(lifecycle),
)
check('Stale planner caches are removed on activation', !lifecycle.after.includes('my-daily-planner-stale-lifecycle-test'), JSON.stringify(lifecycle.after))
check('User task data is untouched by the worker lifecycle', lifecycle.dataBefore === lifecycle.dataAfter)

// --- iPhone instructions and installed-mode visibility ----------------------

const iphone = devices['iPhone 13']
const iosContext = await browser.newContext({
  viewport: iphone.viewport,
  userAgent: iphone.userAgent,
  deviceScaleFactor: iphone.deviceScaleFactor,
  isMobile: iphone.isMobile,
  hasTouch: iphone.hasTouch,
})
const iosPage = await iosContext.newPage()
await iosPage.goto(BASE, { waitUntil: 'networkidle' })
const iosButton = iosPage.getByRole('button', { name: 'How to install on iPhone' })
check('iPhone users see an install button', await iosButton.isVisible())
await iosButton.click()
const iosDialog = iosPage.getByRole('dialog')
check('iPhone install instructions open', await iosDialog.isVisible())
const instructions = await iosDialog.innerText()
check(
  'iPhone instructions mention Safari and Add to Home Screen',
  /Safari/.test(instructions) && /Share/.test(instructions) && /Add to Home Screen/.test(instructions),
  instructions,
)
check(
  'Mobile header does not overflow horizontally',
  await iosPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
)
await iosPage.screenshot({ path: path.join(ART, 'pwa-ios-install.png'), fullPage: false })
await iosDialog.getByRole('button', { name: 'Got it' }).click()
check('iPhone instructions close', !(await iosDialog.isVisible().catch(() => false)))
await iosContext.close()

const standaloneContext = await browser.newContext({ viewport: { width: 390, height: 844 } })
await standaloneContext.addInitScript(() => {
  const originalMatchMedia = window.matchMedia.bind(window)
  window.matchMedia = (query) => {
    if (query.includes('display-mode: standalone')) {
      return {
        matches: true,
        media: query,
        onchange: null,
        addListener() {},
        removeListener() {},
        addEventListener() {},
        removeEventListener() {},
        dispatchEvent: () => false,
      }
    }
    return originalMatchMedia(query)
  }
})
const standalonePage = await standaloneContext.newPage()
await standalonePage.goto(BASE, { waitUntil: 'networkidle' })
await standalonePage.evaluate(() => window.dispatchEvent(new Event('beforeinstallprompt')))
await standalonePage.waitForTimeout(300)
check(
  'Install button is hidden when running in standalone (installed) mode',
  (await standalonePage.getByRole('button', { name: /Install app|How to install on iPhone/ }).count()) === 0,
)
await standaloneContext.close()

check(
  'No third-party requests are made',
  [...requestOrigins].every((origin) => origin === ORIGIN || origin === 'null'),
  JSON.stringify([...requestOrigins]),
)
check('No console errors or warnings occurred', consoleIssues.length === 0, consoleIssues.join(' | '))

// --- Report ----------------------------------------------------------------

const output = [
  'My Daily Planner PWA verification',
  `Base: ${BASE}`,
  `Date: ${new Date().toISOString()}`,
  `Chrome installability errors: ${installabilityErrors === null ? 'API unavailable' : JSON.stringify(installabilityErrors)}`,
  `Manifest debug: ${manifestDebug ? JSON.stringify({ url: manifestDebug.url, errors: manifestDebug.errors }) : 'unavailable'}`,
  '',
  ...checks,
  '',
  '--- PROBLEMS ---',
  problems.length ? problems.join('\n') : 'none',
].join('\n')

console.log(output)
fs.writeFileSync(path.join(ART, 'pwa-report.txt'), `${output}\n`)
await browser.close()
if (problems.length) process.exitCode = 1
