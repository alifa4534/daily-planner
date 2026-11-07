// Service workers are intentionally only registered in production: a worker
// caching dev-server responses would break Vite's hot reload and give a stale
// preview. Vite serves the same app at /. The worker never touches localStorage.
export function registerServiceWorker() {
  if (!import.meta.env.PROD) return
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return

  const register = () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((registration) => {
        const checkForUpdate = () => {
          if (document.visibilityState === 'visible') {
            registration.update().catch(() => {
              // Offline or a temporary network error: the current worker is still fine.
            })
          }
        }

        document.addEventListener('visibilitychange', checkForUpdate)
        window.addEventListener('focus', checkForUpdate)
      })
      .catch(() => {
        // The app works normally without a service worker (for example on an
        // unsupported browser or when access is blocked by policy).
      })
  }

  if (document.readyState === 'complete') register()
  else window.addEventListener('load', register, { once: true })
}
