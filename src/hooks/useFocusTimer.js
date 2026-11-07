import { useEffect, useRef, useState } from 'react'
import {
  FOCUS_DURATION,
  MAX_FOCUS_SESSIONS,
  createFocusSessionId,
  focusSessionsToday,
  formatFocusClock,
  loadFocusState,
  saveFocusState,
} from '../lib/focus.js'
import { todayISO } from '../lib/date.js'

/**
 * A timestamp-based 25-minute timer. The page can be hidden or the device can
 * sleep: when it wakes up the remaining time is recalculated from `endAt`.
 */
export function useFocusTimer() {
  const initial = useRef(null)
  if (initial.current === null) initial.current = loadFocusState()

  const [sessions, setSessions] = useState(initial.current.sessions)
  const [mode, setMode] = useState(initial.current.mode)
  const [remaining, setRemaining] = useState(initial.current.remaining)
  const [endAt, setEndAt] = useState(initial.current.endAt)
  const sessionId = useRef(initial.current.sessionId)

  // Persist the absolute end time, not every ticking second.
  useEffect(() => {
    const timer =
      mode === 'running' && endAt
        ? {
            state: 'running',
            endAt,
            duration: FOCUS_DURATION,
            sessionId: sessionId.current,
          }
        : mode === 'paused'
          ? {
              state: 'paused',
              remaining,
              duration: FOCUS_DURATION,
              sessionId: sessionId.current,
            }
          : null
    saveFocusState({ sessions, timer })
    // `remaining` is intentionally read when the mode changes; running time
    // is saved through `endAt` and must not rewrite localStorage every second.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessions, mode, endAt])

  useEffect(() => {
    if (mode !== 'running' || !endAt) return undefined

    function update() {
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000))
      setRemaining(left)
      if (left > 0) return

      setMode('complete')
      const completedId = sessionId.current
      if (!completedId) return
      setSessions((current) => {
        if (current.some((session) => session.id === completedId)) return current
        return [
          ...current,
          {
            id: completedId,
            completedAt: new Date(endAt).toISOString(),
            minutes: Math.round(FOCUS_DURATION / 60),
          },
        ].slice(-MAX_FOCUS_SESSIONS)
      })
    }

    update()
    const interval = window.setInterval(update, 250)
    window.addEventListener('focus', update)
    document.addEventListener('visibilitychange', update)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', update)
      document.removeEventListener('visibilitychange', update)
    }
  }, [mode, endAt])

  useEffect(() => {
    document.title =
      mode === 'running' ? `${formatFocusClock(remaining)} · Focus · Daily Planner` : 'My Daily Planner'
    return () => {
      document.title = 'My Daily Planner'
    }
  }, [mode, remaining])

  function start() {
    if (mode === 'running') return
    if (mode === 'paused') {
      setEndAt(Date.now() + Math.max(remaining, 1) * 1000)
      setMode('running')
      return
    }
    sessionId.current = createFocusSessionId()
    setRemaining(FOCUS_DURATION)
    setEndAt(Date.now() + FOCUS_DURATION * 1000)
    setMode('running')
  }

  function pause() {
    if (mode !== 'running' || !endAt) return
    const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000))
    setRemaining(left)
    setEndAt(null)
    setMode(left === 0 ? 'complete' : 'paused')
  }

  function reset() {
    setRemaining(FOCUS_DURATION)
    setEndAt(null)
    setMode('idle')
    sessionId.current = null
  }

  const todaySessions = focusSessionsToday(sessions)

  return {
    mode,
    remaining,
    progress: Math.min(1, Math.max(0, 1 - remaining / FOCUS_DURATION)),
    clock: formatFocusClock(remaining),
    isRunning: mode === 'running',
    isPaused: mode === 'paused',
    isComplete: mode === 'complete',
    sessions,
    sessionsToday: todaySessions.length,
    minutesToday: todaySessions.reduce((total, session) => total + session.minutes, 0),
    start,
    pause,
    reset,
    today: todayISO(),
  }
}
