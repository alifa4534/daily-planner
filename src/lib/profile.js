export const PROFILE_KEY = 'my-daily-planner:profile'
const MAX_NAME = 40

export function loadProfile() {
  if (typeof window === 'undefined') return { name: '' }
  try {
    const parsed = JSON.parse(window.localStorage.getItem(PROFILE_KEY) || 'null')
    const name = typeof parsed?.name === 'string' ? parsed.name.trim().slice(0, MAX_NAME) : ''
    return { name }
  } catch {
    return { name: '' }
  }
}

export function saveProfile(profile) {
  if (typeof window === 'undefined') return
  try {
    const name = typeof profile?.name === 'string' ? profile.name.trim().slice(0, MAX_NAME) : ''
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify({ name }))
  } catch {
    // The profile still works for this session in memory.
  }
}

export function displayName(profile) {
  return profile?.name?.trim() || 'friend'
}

export function initialsFor(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return 'P'
  if (parts.length === 1) return parts[0][0].toUpperCase()
  return `${parts[0][0]}${parts.at(-1)[0]}`.toUpperCase()
}
