import { toISODate, todayISO } from './date.js'

export const FOCUS_KEY = 'my-daily-planner:focus:v1'
export const FOCUS_DURATION = 25 * 60
export const MAX_FOCUS_SESSIONS = 500

function validSession(session) {
  if (!session || typeof session !== 'object') return null
  const minutes = Number(session.minutes)
  const completedAt = new Date(session.completedAt)
  if (typeof session.id !== 'string' || !session.id || Number.isNaN(completedAt.getTime())) {
    return null
  }
  return {
    id: session.id,
    completedAt: completedAt.toISOString(),
    minutes: Number.isFinite(minutes) && minutes > 0 ? Math.min(Math.round(minutes), 180) : 25,
  }
}

function cleanSessions(value) {
  if (!Array.isArray(value)) return []
  const seen = new Set()
  const sessions = []
  for (const raw of value) {
    const session = validSession(raw)
    if (!session || seen.has(session.id)) continue
    seen.add(session.id)
    sessions.push(session)
  }
  return sessions.slice(-MAX_FOCUS_SESSIONS)
}

export function createFocusSessionId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `focus-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

/**
 * Restore the timer from an absolute end time rather than trusting a tick
 * counter, so background tabs, sleep and reloads do not lose time.
 */
export function loadFocusState() {
  const empty = {
    sessions: [],
    mode: 'idle',
    remaining: FOCUS_DURATION,
    endAt: null,
    sessionId: null,
  }
  if (typeof window === 'undefined') return empty

  try {
    const parsed = JSON.parse(window.localStorage.getItem(FOCUS_KEY) || 'null')
    if (!parsed || typeof parsed !== 'object') return empty
    let sessions = cleanSessions(parsed.sessions)
    const timer = parsed.timer
    if (!timer || typeof timer !== 'object') return { ...empty, sessions }

    const duration = Number(timer.duration)
    const total = Number.isFinite(duration)
      ? Math.min(Math.max(Math.round(duration), 60), 180 * 60)
      : FOCUS_DURATION

    if (timer.state === 'running' && Number.isFinite(Number(timer.endAt))) {
      const endAt = Number(timer.endAt)
      const remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000))
      const sessionId = typeof timer.sessionId === 'string' ? timer.sessionId : null
      if (remaining === 0) {
        if (sessionId && !sessions.some((session) => session.id === sessionId)) {
          sessions = [
            ...sessions,
            {
              id: sessionId,
              completedAt: new Date(endAt).toISOString(),
              minutes: Math.max(1, Math.round(total / 60)),
            },
          ].slice(-MAX_FOCUS_SESSIONS)
        }
        return {
          sessions,
          mode: 'complete',
          remaining: 0,
          endAt: null,
          sessionId: null,
        }
      }
      return {
        sessions,
        mode: 'running',
        remaining,
        endAt,
        sessionId,
      }
    }

    if (timer.state === 'paused') {
      const paused = Number(timer.remaining)
      return {
        sessions,
        mode: 'paused',
        remaining: Number.isFinite(paused)
          ? Math.min(Math.max(Math.ceil(paused), 0), total)
          : total,
        endAt: null,
        sessionId: typeof timer.sessionId === 'string' ? timer.sessionId : null,
      }
    }
  } catch {
    // Fall through to an idle timer.
  }
  return empty
}

export function saveFocusState({ sessions, timer }) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(
      FOCUS_KEY,
      JSON.stringify({
        sessions: cleanSessions(sessions),
        timer: timer ?? null,
      }),
    )
  } catch {
    // The timer continues in memory if the browser quota is full.
  }
}

export function focusSessionsToday(sessions, today = todayISO()) {
  return sessions.filter(
    (session) => toISODate(new Date(session.completedAt)) === today,
  )
}

export function focusWeekMinutes(sessions, days) {
  const allowed = new Set(days.map((day) => day.iso))
  return sessions.reduce(
    (total, session) =>
      allowed.has(toISODate(new Date(session.completedAt))) ? total + session.minutes : total,
    0,
  )
}

export function totalFocusMinutes(sessions) {
  return sessions.reduce((total, session) => total + session.minutes, 0)
}

/** "45 min", "2h", or "2h 15m" from recorded completed minutes. */
export function formatFocusDuration(minutes) {
  const safe = Math.max(0, Math.round(Number(minutes) || 0))
  if (safe < 60) return `${safe} min`
  const hours = Math.floor(safe / 60)
  const remainder = safe % 60
  return remainder === 0 ? `${hours}h` : `${hours}h ${remainder}m`
}

export function formatFocusClock(seconds) {
  const safe = Math.max(0, Math.round(seconds))
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`
}
