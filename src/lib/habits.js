import { isValidISODate, parseISODate, toISODate, todayISO } from './date.js'

export const HABITS_KEY = 'my-daily-planner:habits:v1'
export const MAX_HABIT_DAYS = 730

export const HABITS = [
  {
    id: 'reading',
    label: 'Reading',
    description: 'A few pages counts.',
    tone: 'lavender',
    icon: 'book',
  },
  {
    id: 'exercise',
    label: 'Exercise',
    description: 'Move a little today.',
    tone: 'peach',
    icon: 'exercise',
  },
  {
    id: 'water',
    label: 'Drink Water',
    description: 'Keep a glass nearby.',
    tone: 'sky',
    icon: 'water',
  },
  {
    id: 'meditation',
    label: 'Meditation',
    description: 'A quiet minute or two.',
    tone: 'mint',
    icon: 'meditation',
  },
]

export const HABIT_IDS = HABITS.map((habit) => habit.id)

function emptyHabits() {
  return Object.fromEntries(HABIT_IDS.map((id) => [id, []]))
}

function cleanDates(value) {
  if (!Array.isArray(value)) return []
  const dates = [...new Set(value.filter((date) => isValidISODate(date)))].sort()
  return dates.slice(-MAX_HABIT_DAYS)
}

/** Habit history is deliberately separate from the existing task storage key. */
export function loadHabits() {
  const empty = emptyHabits()
  if (typeof window === 'undefined') return empty
  try {
    const raw = window.localStorage.getItem(HABITS_KEY)
    if (!raw) return empty
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return empty
    const completions = parsed.completions && typeof parsed.completions === 'object'
      ? parsed.completions
      : parsed
    return Object.fromEntries(HABIT_IDS.map((id) => [id, cleanDates(completions[id])]))
  } catch {
    return empty
  }
}

export function saveHabits(habits) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(HABITS_KEY, JSON.stringify({ completions: habits }))
  } catch {
    // The app still works in memory when storage is unavailable.
  }
}

export function isHabitDone(habits, id, date = todayISO()) {
  return Array.isArray(habits[id]) && habits[id].includes(date)
}

/** Add or remove today's check-in without touching any other day. */
export function toggleHabit(habits, id, date = todayISO()) {
  if (!HABIT_IDS.includes(id) || !isValidISODate(date)) return habits
  const dates = habits[id] ?? []
  const next = dates.includes(date)
    ? dates.filter((entry) => entry !== date)
    : [...dates, date].sort().slice(-MAX_HABIT_DAYS)
  return { ...habits, [id]: next }
}

export function habitWeekCount(habits, id, days) {
  const dates = new Set(habits[id] ?? [])
  return days.reduce((count, day) => count + (dates.has(day.iso) ? 1 : 0), 0)
}

/**
 * The current streak includes today when checked in, or continues from
 * yesterday when today has not been marked yet. A missed full day resets it.
 */
export function habitStreak(habits, id, today = todayISO()) {
  const dates = new Set(habits[id] ?? [])
  const cursor = parseISODate(today)
  if (!cursor) return 0
  if (!dates.has(today)) cursor.setDate(cursor.getDate() - 1)

  let streak = 0
  while (streak < MAX_HABIT_DAYS && dates.has(toISODate(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export function completedHabitsToday(habits, today = todayISO()) {
  return HABIT_IDS.filter((id) => isHabitDone(habits, id, today)).length
}

/** Total check-ins across every habit, counting each habit once per day. */
export function totalHabitCheckIns(habits) {
  return HABIT_IDS.reduce((total, id) => total + new Set(habits[id] ?? []).size, 0)
}

/**
 * Longest run of consecutive days ever recorded for a habit. Unlike
 * habitStreak, this is not reset by a missed day after the run ended.
 */
export function habitBestStreak(habits, id) {
  const dates = [...new Set(habits[id] ?? [])]
    .filter((date) => isValidISODate(date))
    .sort()
  if (dates.length === 0) return 0

  let best = 1
  let run = 1
  let previous = parseISODate(dates[0])
  for (const value of dates.slice(1)) {
    const current = parseISODate(value)
    const expected = new Date(previous)
    expected.setDate(expected.getDate() + 1)
    run = toISODate(expected) === value ? run + 1 : 1
    best = Math.max(best, run)
    previous = current
  }
  return best
}

/** Days on which all four habits were checked in. */
export function perfectHabitDays(habits) {
  const counts = new Map()
  for (const id of HABIT_IDS) {
    for (const date of new Set(habits[id] ?? [])) {
      counts.set(date, (counts.get(date) ?? 0) + 1)
    }
  }
  return [...counts.values()].filter((count) => count === HABIT_IDS.length).length
}
