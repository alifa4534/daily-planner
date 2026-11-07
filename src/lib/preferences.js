/**
 * Display preferences live under their own key so existing task, habit, focus
 * and profile storage stays untouched.
 */
export const PREFERENCES_KEY = 'my-daily-planner:preferences:v1'

export const DEFAULT_PREFERENCES = Object.freeze({
  timeFormat: '12h',
  weekStartsOn: 0,
})

export function normalizePreferences(value) {
  const timeFormat = value?.timeFormat === '24h' ? '24h' : '12h'
  const weekStartsOn = value?.weekStartsOn === 1 ? 1 : 0
  return { timeFormat, weekStartsOn }
}

export function loadPreferences() {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFERENCES }
  try {
    const parsed = JSON.parse(window.localStorage.getItem(PREFERENCES_KEY) || 'null')
    return normalizePreferences(parsed)
  } catch {
    return { ...DEFAULT_PREFERENCES }
  }
}

export function savePreferences(preferences) {
  const normalized = normalizePreferences(preferences)
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(normalized))
    } catch {
      // Preferences still apply for this session when storage is unavailable.
    }
  }
  return normalized
}

export function resetPreferences() {
  return savePreferences(DEFAULT_PREFERENCES)
}
