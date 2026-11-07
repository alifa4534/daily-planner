// Date helpers tuned for a Bangladesh audience: day-month-year order and a
// 12-hour clock by default. Clock and week-start preferences are stored
// separately and can be changed in Settings.

import { loadPreferences } from './preferences.js'

const DAY_MS = 24 * 60 * 60 * 1000

/** Local-date ISO string (YYYY-MM-DD) without UTC shifting. */
export function toISODate(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function todayISO() {
  return toISODate(new Date())
}

/** Parse YYYY-MM-DD as a local date at midnight. Returns null if invalid. */
export function parseISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  ) {
    return null
  }
  return date
}

export function isValidISODate(value) {
  return parseISODate(value) !== null
}

export function isValidTime(value) {
  if (value === '') return true
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

/** "Monday, 2 November 2026" */
export function formatLongDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

/** "2 Nov 2026" */
export function formatShortDate(isoDate) {
  const date = parseISODate(isoDate)
  if (!date) return ''
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

/** "2:30 PM" by default, or "14:30" when the 24-hour preference is active. */
export function formatTime(value, timeFormat = loadPreferences().timeFormat) {
  if (!value || !isValidTime(value)) return ''
  const [hours, minutes] = value.split(':').map(Number)
  if (timeFormat === '24h') {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
  }
  const suffix = hours >= 12 ? 'PM' : 'AM'
  const hour12 = hours % 12 === 0 ? 12 : hours % 12
  return `${hour12}:${String(minutes).padStart(2, '0')} ${suffix}`
}

export function startOfWeek(date = new Date(), weekStartsOn = 0) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const offset = (start.getDay() - (weekStartsOn === 1 ? 1 : 0) + 7) % 7
  start.setDate(start.getDate() - offset)
  return start
}

/** Kept for callers that explicitly want a Sunday-based week. */
export function startOfWeekSunday(date = new Date()) {
  return startOfWeek(date, 0)
}

/** Seven days starting on the saved preference (Sunday by default). */
export function getWeekDays(date = new Date(), weekStartsOn = loadPreferences().weekStartsOn) {
  const start = startOfWeek(date, weekStartsOn)
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start)
    day.setDate(start.getDate() + index)
    return {
      iso: toISODate(day),
      weekday: new Intl.DateTimeFormat('en-GB', { weekday: 'short' }).format(day),
      dayNumber: day.getDate(),
      isToday: toISODate(day) === todayISO(),
    }
  })
}

export function daysFromToday(isoDate) {
  const target = parseISODate(isoDate)
  if (!target) return null
  const today = parseISODate(todayISO())
  return Math.round((target - today) / DAY_MS)
}

/** "Today", "Tomorrow", "Yesterday", or "2 Nov 2026". */
export function formatRelativeDueDate(isoDate) {
  const diff = daysFromToday(isoDate)
  if (diff === null) return ''
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  return formatShortDate(isoDate)
}

/** True when a task's due date/time is in the past. */
export function isOverdue(task) {
  if (task.completed || !task.dueDate) return false
  const date = parseISODate(task.dueDate)
  if (!date) return false
  if (!task.dueTime) {
    const endOfDay = new Date(date)
    endOfDay.setHours(23, 59, 59, 999)
    return endOfDay.getTime() < Date.now()
  }
  const [h, m] = task.dueTime.split(':').map(Number)
  const due = new Date(date)
  due.setHours(h, m, 0, 0)
  return due.getTime() < Date.now()
}

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** Weekday column labels in the user's preferred order. */
export function getWeekdayLabels(weekStartsOn = loadPreferences().weekStartsOn) {
  const offset = weekStartsOn === 1 ? 1 : 0
  return Array.from({ length: 7 }, (_, index) => WEEKDAY_SHORT[(index + offset) % 7])
}

export function greetingForHour(hour = new Date().getHours()) {
  if (hour < 5) return 'Good night'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  if (hour < 21) return 'Good evening'
  return 'Good night'
}
