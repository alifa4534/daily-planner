// Theme preference is stored separately from task data so existing
// planner storage stays untouched.

export const THEME_KEY = 'my-daily-planner:theme'
export const THEMES = ['light', 'dark']

export function loadTheme() {
  if (typeof window === 'undefined') return 'light'
  try {
    const stored = window.localStorage.getItem(THEME_KEY)
    return stored === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export function saveTheme(theme) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(THEME_KEY, theme)
  } catch {
    // Preference cannot be saved (private mode or full quota); the theme still applies.
  }
}

export function applyTheme(theme) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (theme === 'dark') root.dataset.theme = 'dark'
  else root.removeAttribute('data-theme')

  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b1210' : '#F8FAF9')
}
