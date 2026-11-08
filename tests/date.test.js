import test from 'node:test'
import assert from 'node:assert/strict'

import {
  daysFromToday,
  formatRelativeDueDate,
  formatTime,
  getWeekDays,
  getWeekdayLabels,
  greetingForHour,
  isOverdue,
  isValidISODate,
  isValidTime,
  parseISODate,
  startOfWeek,
  toISODate,
} from '../src/lib/date.js'

const KNOWN_WEDNESDAY = new Date(2026, 10, 4) // Wednesday, 4 November 2026

test('toISODate formats local dates without UTC shifting', () => {
  assert.equal(toISODate(new Date(2026, 10, 8)), '2026-11-08')
  assert.equal(toISODate(new Date(2026, 0, 1, 23, 59)), '2026-01-01')
  assert.equal(toISODate(new Date(2026, 11, 31, 0, 0)), '2026-12-31')
})

test('parseISODate returns local midnight dates', () => {
  const date = parseISODate('2026-11-08')
  assert.equal(date.getFullYear(), 2026)
  assert.equal(date.getMonth(), 10)
  assert.equal(date.getDate(), 8)
  assert.equal(date.getHours(), 0)
})

test('parseISODate rejects impossible dates and wrong shapes', () => {
  assert.equal(parseISODate('2026-02-30'), null)
  assert.equal(parseISODate('2026-13-01'), null)
  assert.equal(parseISODate('08-11-2026'), null)
  assert.equal(parseISODate('2026-11-8'), null)
  assert.equal(parseISODate(''), null)
  assert.equal(parseISODate(null), null)
})

test('isValidISODate mirrors parseISODate', () => {
  assert.equal(isValidISODate('2026-02-28'), true)
  assert.equal(isValidISODate('2026-02-29'), false)
  assert.equal(isValidISODate('2026-02-30'), false)
})

test('isValidTime accepts empty and 24-hour values only', () => {
  assert.equal(isValidTime(''), true)
  assert.equal(isValidTime('00:00'), true)
  assert.equal(isValidTime('23:59'), true)
  assert.equal(isValidTime('24:00'), false)
  assert.equal(isValidTime('9:30'), false)
  assert.equal(isValidTime('09:75'), false)
  assert.equal(isValidTime(undefined), false)
})

test('formatTime honours the 12-hour and 24-hour preference', () => {
  assert.equal(formatTime('13:05', '12h'), '1:05 PM')
  assert.equal(formatTime('13:05', '24h'), '13:05')
  assert.equal(formatTime('00:05', '12h'), '12:05 AM')
  assert.equal(formatTime('12:00', '12h'), '12:00 PM')
  assert.equal(formatTime('09:30', '12h'), '9:30 AM')
  assert.equal(formatTime('', '12h'), '')
  assert.equal(formatTime('25:00', '12h'), '')
})

test('startOfWeek returns Sunday by default and Monday when configured', () => {
  assert.equal(toISODate(startOfWeek(KNOWN_WEDNESDAY, 0)), '2026-11-01')
  assert.equal(toISODate(startOfWeek(KNOWN_WEDNESDAY, 1)), '2026-11-02')
})

test('startOfWeek is stable when the date is already the week start', () => {
  const sunday = new Date(2026, 10, 1)
  assert.equal(toISODate(startOfWeek(sunday, 0)), '2026-11-01')
})

test('getWeekDays returns seven consecutive days for the chosen week start', () => {
  const sundayWeek = getWeekDays(KNOWN_WEDNESDAY, 0)
  assert.equal(sundayWeek.length, 7)
  assert.equal(sundayWeek[0].iso, '2026-11-01')
  assert.equal(sundayWeek[6].iso, '2026-11-07')
  assert.equal(sundayWeek[3].weekday, 'Wed')
  assert.equal(sundayWeek[0].dayNumber, 1)

  const mondayWeek = getWeekDays(KNOWN_WEDNESDAY, 1)
  assert.equal(mondayWeek[0].iso, '2026-11-02')
  assert.equal(mondayWeek[6].iso, '2026-11-08')
})

test('getWeekDays flags today exactly once', () => {
  const week = getWeekDays(new Date(), 0)
  assert.equal(week.filter((day) => day.isToday).length, 1)
})

test('getWeekdayLabels rotates for the week-start preference', () => {
  assert.deepEqual(getWeekdayLabels(0), ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])
  assert.deepEqual(getWeekdayLabels(1), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
})

test('daysFromToday measures whole days in both directions', () => {
  const today = toISODate(new Date())
  assert.equal(daysFromToday(today), 0)
  const plusTwo = new Date()
  plusTwo.setDate(plusTwo.getDate() + 2)
  assert.equal(daysFromToday(toISODate(plusTwo)), 2)
  const minusOne = new Date()
  minusOne.setDate(minusOne.getDate() - 1)
  assert.equal(daysFromToday(toISODate(minusOne)), -1)
  assert.equal(daysFromToday('not-a-date'), null)
})

test('formatRelativeDueDate uses friendly words for nearby days', () => {
  const today = new Date()
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)

  assert.equal(formatRelativeDueDate(toISODate(today)), 'Today')
  assert.equal(formatRelativeDueDate(toISODate(tomorrow)), 'Tomorrow')
  assert.equal(formatRelativeDueDate(toISODate(yesterday)), 'Yesterday')
  assert.equal(formatRelativeDueDate(''), '')
})

test('greetingForHour changes at the documented boundaries', () => {
  assert.equal(greetingForHour(0), 'Good night')
  assert.equal(greetingForHour(4), 'Good night')
  assert.equal(greetingForHour(5), 'Good morning')
  assert.equal(greetingForHour(11), 'Good morning')
  assert.equal(greetingForHour(12), 'Good afternoon')
  assert.equal(greetingForHour(16), 'Good afternoon')
  assert.equal(greetingForHour(17), 'Good evening')
  assert.equal(greetingForHour(20), 'Good evening')
  assert.equal(greetingForHour(21), 'Good night')
  assert.equal(greetingForHour(23), 'Good night')
})

test('isOverdue flags past due dates but never completed tasks', () => {
  const past = new Date()
  past.setDate(past.getDate() - 2)
  const future = new Date()
  future.setDate(future.getDate() + 2)

  assert.equal(isOverdue({ dueDate: toISODate(past) }), true)
  assert.equal(isOverdue({ dueDate: toISODate(past), completed: true }), false)
  assert.equal(isOverdue({ dueDate: toISODate(future) }), false)
  assert.equal(isOverdue({ dueDate: '' }), false)
  assert.equal(isOverdue({ dueDate: '2026-02-30' }), false)
  assert.equal(isOverdue({}), false)
})
