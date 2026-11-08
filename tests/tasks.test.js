import test from 'node:test'
import assert from 'node:assert/strict'

import {
  MAX_TASKS,
  buildExport,
  countByFilter,
  createTask,
  normalizeCategory,
  normalizeTask,
  parseImport,
  selectTasks,
} from '../src/lib/tasks.js'
import { todayISO, toISODate } from '../src/lib/date.js'

function isoOffset(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return toISODate(date)
}

test('normalizeCategory lowercases known ids and rejects anything unknown', () => {
  assert.equal(normalizeCategory(' STUDY '), 'study')
  assert.equal(normalizeCategory('Work'), 'work')
  assert.equal(normalizeCategory('gardening'), '')
  assert.equal(normalizeCategory(''), '')
  assert.equal(normalizeCategory(null), '')
  assert.equal(normalizeCategory(42), '')
})

test('normalizeTask trims, clamps and defaults fields', () => {
  const task = normalizeTask({ title: '  Write report  ', dueDate: 'not-a-date', priority: 'urgent' })
  assert.equal(task.title, 'Write report')
  assert.equal(task.dueDate, '')
  assert.equal(task.priority, 'medium')
  assert.equal(task.category, '')
  assert.equal(task.completed, false)
  assert.equal(typeof task.id, 'string')
  assert.ok(task.id.length > 0)
})

test('normalizeTask rejects non-objects and empty titles', () => {
  assert.equal(normalizeTask(null), null)
  assert.equal(normalizeTask([]), null)
  assert.equal(normalizeTask({ title: '   ' }), null)
  assert.equal(normalizeTask({ title: 7 }), null)
})

test('createTask always starts incomplete with a medium default', () => {
  const task = createTask({ title: 'Buy milk', category: 'shopping' })
  assert.equal(task.title, 'Buy milk')
  assert.equal(task.category, 'shopping')
  assert.equal(task.completed, false)
  assert.equal(task.priority, 'medium')
})

test('parseImport reads the v2 envelope and keeps notes', () => {
  const payload = JSON.stringify({
    app: 'My Daily Planner',
    version: 2,
    exportedAt: '2026-11-01T10:00:00.000Z',
    tasks: [{ title: 'One', completed: true, category: 'study' }],
    notes: 'Remember the milk',
  })
  const result = parseImport(payload)
  assert.equal(result.tasks.length, 1)
  assert.equal(result.tasks[0].title, 'One')
  assert.equal(result.tasks[0].completed, true)
  assert.equal(result.notes, 'Remember the milk')
})

test('parseImport truncates notes to the stored maximum', () => {
  const payload = JSON.stringify({ tasks: [], notes: 'x'.repeat(2500) })
  assert.equal(parseImport(payload).notes.length, 2000)
})

test('parseImport still accepts a bare legacy array of tasks', () => {
  const result = parseImport(JSON.stringify([{ title: 'Legacy task', completed: false }]))
  assert.equal(result.tasks.length, 1)
  assert.equal(result.tasks[0].title, 'Legacy task')
  assert.equal(result.notes, undefined)
})

test('parseImport treats a missing or unknown category as no category', () => {
  const result = parseImport(
    JSON.stringify([{ title: 'A' }, { title: 'B', category: 'gardening' }, { title: 'C', category: 'WORK' }]),
  )
  assert.equal(result.tasks[0].category, '')
  assert.equal(result.tasks[1].category, '')
  assert.equal(result.tasks[2].category, 'work')
})

test('parseImport rejects malformed JSON with a readable message', () => {
  assert.throws(() => parseImport('{not json'), /not valid JSON/)
})

test('parseImport rejects payloads without a task list', () => {
  assert.throws(() => parseImport(JSON.stringify({ notes: 'hi' })), /No task list found/)
  assert.throws(() => parseImport(JSON.stringify('a string')), /No task list found/)
})

test('parseImport rejects individual invalid tasks instead of silently dropping them', () => {
  assert.throws(() => parseImport(JSON.stringify([{ title: 'ok' }, { title: '' }])), /Task 2 is missing a title/)
  assert.throws(() => parseImport(JSON.stringify([null])), /Task 1 is not a valid task object/)
  assert.throws(
    () => parseImport(JSON.stringify([{ title: 'Bad date', dueDate: '2026-02-30' }])),
    /Task 1 has an invalid due date/,
  )
  assert.throws(
    () => parseImport(JSON.stringify([{ title: 'Bad time', dueTime: '25:00' }])),
    /Task 1 has an invalid due time/,
  )
})

test('parseImport refuses oversized backups', () => {
  const tasks = Array.from({ length: MAX_TASKS + 1 }, (_, index) => ({ title: `Task ${index}` }))
  assert.throws(() => parseImport(JSON.stringify(tasks)), /too many tasks/)
})

test('buildExport writes the version 2 envelope', () => {
  const tasks = [createTask({ title: 'Exported' })]
  const exported = buildExport({ tasks, notes: 'note' })
  assert.equal(exported.app, 'My Daily Planner')
  assert.equal(exported.version, 2)
  assert.ok(!Number.isNaN(Date.parse(exported.exportedAt)))
  assert.equal(exported.tasks.length, 1)
  assert.equal(exported.notes, 'note')
})

test('countByFilter counts today, completed and pending tasks', () => {
  const tasks = [
    createTask({ title: 'Due today 1', dueDate: todayISO() }),
    createTask({ title: 'Due today 2', dueDate: todayISO() }),
    normalizeTask({ title: 'Later', dueDate: isoOffset(5) }),
    normalizeTask({ title: 'Done', completed: true }),
  ]
  assert.equal(countByFilter(tasks, 'all'), 4)
  assert.equal(countByFilter(tasks, 'today'), 2)
  assert.equal(countByFilter(tasks, 'completed'), 1)
  assert.equal(countByFilter(tasks, 'pending'), 3)
})

test('selectTasks keeps completed tasks below unfinished ones', () => {
  const tasks = [
    normalizeTask({ title: 'Done', completed: true, priority: 'high' }),
    normalizeTask({ title: 'Open', priority: 'low' }),
  ]
  const ordered = selectTasks(tasks, { sort: 'priority' })
  assert.deepEqual(
    ordered.map((task) => task.title),
    ['Open', 'Done'],
  )
})

test('selectTasks puts overdue tasks first while sorting by priority', () => {
  const tasks = [
    normalizeTask({ title: 'Future', dueDate: isoOffset(3), priority: 'high' }),
    normalizeTask({ title: 'Overdue', dueDate: isoOffset(-2), priority: 'high' }),
  ]
  const ordered = selectTasks(tasks, { sort: 'priority' })
  assert.equal(ordered[0].title, 'Overdue')
})

test('selectTasks filters by category, uncategorized and search text', () => {
  const tasks = [
    normalizeTask({ title: 'Study notes', category: 'study' }),
    normalizeTask({ title: 'Plain item' }),
    normalizeTask({ title: 'Groceries', category: 'shopping', description: 'milk and eggs' }),
  ]
  assert.equal(selectTasks(tasks, { category: 'study' }).length, 1)
  assert.equal(selectTasks(tasks, { category: 'uncategorized' }).length, 1)
  assert.equal(selectTasks(tasks, { search: 'eggs' }).length, 1)
  assert.equal(selectTasks(tasks, { search: 'missing' }).length, 0)
})

test('selectTasks sort=newest orders by createdAt descending', () => {
  const older = normalizeTask({ title: 'Older', createdAt: '2026-01-01T00:00:00.000Z' })
  const newer = normalizeTask({ title: 'Newer', createdAt: '2026-06-01T00:00:00.000Z' })
  const ordered = selectTasks([older, newer], { sort: 'newest' })
  assert.deepEqual(
    ordered.map((task) => task.title),
    ['Newer', 'Older'],
  )
})
