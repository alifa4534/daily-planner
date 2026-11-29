/*
 * My Daily Planner service worker.
 *
 * The production build fills in the emitted app-shell file list and a content
 * hash for the cache version. The worker only handles same-origin GET requests
 * for the app itself. It never touches localStorage, so tasks and notes are
 * always owned by the page.
 */

const CACHE_PREFIX = 'my-daily-planner-'
const BUILD_VERSION = '__BUILD_VERSION__'
const CACHE_NAME = `${CACHE_PREFIX}${BUILD_VERSION}`
const PRECACHE = __PRECACHE__
// The deploy base (for example '/daily-planner/'), filled in by the build.
const BASE = '__BASE__'
const INDEX_URL = BASE
const OFFLINE_URL = `${BASE}offline.html`

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting()
})

async function networkFirstNavigation(request) {
  const cache = await caches.open(CACHE_NAME)
  try {
    const response = await fetch(request)
    if (!response.ok) throw new Error(`Navigation failed with ${response.status}`)
    // Keep the latest shell for the next offline launch.
    await cache.put(INDEX_URL, response.clone())
    return response
  } catch {
    const cachedShell = await cache.match(INDEX_URL)
    if (cachedShell) return cachedShell

    const offlinePage = await cache.match(OFFLINE_URL)
    if (offlinePage) return offlinePage

    return new Response(
      '<!doctype html><meta charset="utf-8"><title>Offline</title><p>You are offline. Reconnect and reload My Daily Planner.</p>',
      { headers: { 'Content-Type': 'text/html; charset=utf-8' }, status: 503 },
    )
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME)
  const cached = await cache.match(request)
  if (cached) return cached

  const response = await fetch(request)
  if (response.ok) await cache.put(request, response.clone())
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request))
    return
  }

  if (
    url.pathname.startsWith(`${BASE}assets/`) ||
    url.pathname.startsWith(`${BASE}icons/`) ||
    url.pathname === `${BASE}manifest.webmanifest` ||
    url.pathname === OFFLINE_URL ||
    ['script', 'style', 'image', 'font', 'manifest'].includes(request.destination)
  ) {
    event.respondWith(cacheFirst(request))
  }
})
