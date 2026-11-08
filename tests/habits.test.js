import test from 'node:test'
import assert from 'node:assert/strict'

import {
  HABIT_IDS,
  completedHabitsToday,
  habitBestStreak,
  habitStreak,
  habitWeekCount,
  isHabitDone,
  perfectHabitDays,
  toggleHabit,
  totalHabitCheckIns,
} from '../src/lib/habits.js'
import { toISODate } from '../src/lib/date.js'

function isoOffset(days, from = new Date()) {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  date.setDate(date.getDate() + days)
  return toISODate(date)
}

function emptyHabits() {
  return Object.fromEntries(HABIT_IDS.map((id) => [id, []]))
}

const TODAY = isoOffset(0)

test('there are exactly four habits and their ids are stable', () => {
  assert.deepEqual(HABIT_IDS, ['reading', 'exercise', 'water', 'meditation'])
})

test('isHabitDone checks the requested day only', () => {
  const habits = { ...emptyHabits(), reading: [TODAY] }
  assert.equal(isHabitDone(habits, 'reading', TODAY), true)
  assert.equal(isHabitDone(habits, 'reading', isoOffset(-1)), false)
  assert.equal(isHabitDone(habits, 'water', TODAY), false)
})

test('toggleHabit adds then removes the same day without touching others', () => {
  const yesterday = isoOffset(-1)
  let habits = { ...emptyHabits(), reading: [yesterday] }

  habits = toggleHabit(habits, 'reading', TODAY)
  assert.deepEqual(habits.reading, [yesterday, TODAY].sort())

  habits = toggleHabit(habits, 'reading', TODAY)
  assert.deepEqual(habits.reading, [yesterday])
})

test('toggleHabit ignores unknown habit ids and invalid dates', () => {
  const habits = emptyHabits()
  assert.equal(toggleHabit(habits, 'napping', TODAY), habits)
  assert.equal(toggleHabit(habits, 'reading', '2026-02-30'), habits)
})

test('habitStreak counts consecutive days ending today', () => {
  const habits = { ...emptyHabits(), reading: [isoOffset(-2), isoOffset(-1), TODAY] }
  assert.equal(habitStreak(habits, 'reading', TODAY), 3)
})

test('habitStreak continues from yesterday when today is not checked in yet', () => {
  const habits = { ...emptyHabits(), reading: [isoOffset(-2), isoOffset(-1)] }
  assert.equal(habitStreak(habits, 'reading', TODAY), 2)
})

test('habitStreak resets to 1 when a full day was missed', () => {
  const habits = { ...emptyHabits(), reading: [isoOffset(-2), TODAY] }
  assert.equal(habitStreak(habits, 'reading', TODAY), 1)
})

test('habitStreak is 0 for a habit with no check-ins', () => {
  assert.equal(habitStreak(emptyHabits(), 'exercise', TODAY), 0)
})

test('habitBestStreak returns the longest historical run, not just the current one', () => {
  const habits = {
    ...emptyHabits(),
    exercise: [isoOffset(-20), isoOffset(-19), isoOffset(-18), TODAY],
  }
  assert.equal(habitBestStreak(habits, 'exercise'), 3)
})

test('habitBestStreak counts a single check-in as a streak of one', () => {
  const habits = { ...emptyHabits(), water: [isoOffset(-4)] }
  assert.equal(habitBestStreak(habits, 'water'), 1)
  assert.equal(habitBestStreak(habits, 'meditation'), 0)
})

test('habitBestStreak ignores duplicates and unsorted input', () => {
  const habits = {
    ...emptyHabits(),
    water: [isoOffset(-1), TODAY, isoOffset(-1), isoOffset(-2)],
  }
  assert.equal(habitBestStreak(habits, 'water'), 3)
})

test('habitWeekCount counts only the days in the supplied window', () => {
  const habits = {
    ...emptyHabits(),
    reading: [isoOffset(-8), isoOffset(-2), TODAY],
  }
  const week = [isoOffset(-2), isoOffset(-1), TODAY].map((iso) => ({ iso }))
  assert.equal(habitWeekCount(habits, 'reading', week), 2)
})

test('habitWeekCount is 0 for an empty history', () => {
  const week = [{ iso: TODAY }]
  assert.equal(habitWeekCount(emptyHabits(), 'meditation', week), 0)
})

test('completedHabitsToday and totalHabitCheckIns aggregate across habits', () => {
  const habits = {
    ...emptyHabits(),
    reading: [TODAY],
    water: [TODAY, isoOffset(-1)],
    meditation: [isoOffset(-1)],
  }
  assert.equal(completedHabitsToday(habits, TODAY), 2)
  assert.equal(totalHabitCheckIns(habits), 4)
})

test('perfectHabitDays counts days where all four habits were checked in', () => {
  const day = isoOffset(-3)
  const habits = {
    reading: [day],
    exercise: [day],
    water: [day],
    meditation: [day],
  }
  assert.equal(perfectHabitDays(habits), 1)
  habits.meditation = []
  assert.equal(perfectHabitDays(habits), 0)
})
