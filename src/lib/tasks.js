import { isOverdue, todayISO, isValidISODate, isValidTime } from './date.js'

export const STORAGE_KEY = 'my-daily-planner:v1'
export const PRIORITIES = ['high', 'medium', 'low']
export const CATEGORIES = [
  { id: 'study', label: 'Study' },
  { id: 'work', label: 'Work' },
  { id: 'personal', label: 'Personal' },
  { id: 'shopping', label: 'Shopping' },
  { id: 'other', label: 'Other' },
]
export const CATEGORY_IDS = CATEGORIES.map((category) => category.id)
export const CATEGORY_LABELS = Object.fromEntries(
  CATEGORIES.map((category) => [category.id, category.label]),
)
export const MAX_TASKS = 2000
const MAX_TITLE = 120
const MAX_DESCRIPTION = 500
const MAX_NOTES = 2000

/** Category ids are lowercase; unknown or missing values become "no category". */
export function normalizeCategory(value) {
  if (typeof value !== 'string') return ''
  const key = value.trim().toLowerCase()
  return CATEGORY_IDS.includes(key) ? key : ''
}

export function categoryLabel(category) {
  return CATEGORY_LABELS[category] ?? ''
}

export function createTaskId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `task-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function normalizeTask(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, MAX_TITLE) : ''
  if (!title) return null

  const dueDate = isValidISODate(raw.dueDate) ? raw.dueDate : ''
  const dueTime = isValidTime(raw.dueTime) && raw.dueTime ? raw.dueTime : ''

  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : createTaskId(),
    title,
    description:
      typeof raw.description === 'string' ? raw.description.trim().slice(0, MAX_DESCRIPTION) : '',
    dueDate,
    dueTime,
    priority: PRIORITIES.includes(raw.priority) ? raw.priority : 'medium',
    category: normalizeCategory(raw.category),
    completed: raw.completed === true,
    createdAt:
      typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt))
        ? raw.createdAt
        : new Date().toISOString(),
  }
}

export function createTask({ title, description, dueDate, dueTime, priority, category }) {
  return normalizeTask({
    title,
    description,
    dueDate,
    dueTime,
    priority,
    category,
    completed: false,
    createdAt: new Date().toISOString(),
  })
}

export function loadState() {
  const empty = { tasks: [], notes: '' }
  if (typeof window === 'undefined') return empty
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return empty
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return empty
    const tasks = Array.isArray(parsed.tasks)
      ? parsed.tasks.map(normalizeTask).filter(Boolean).slice(0, MAX_TASKS)
      : []
    const seen = new Set()
    const unique = tasks.map((task) => {
      if (seen.has(task.id)) return { ...task, id: createTaskId() }
      seen.add(task.id)
      return task
    })
    return {
      tasks: unique,
      notes: typeof parsed.notes === 'string' ? parsed.notes.slice(0, MAX_NOTES) : '',
    }
  } catch {
    return empty
  }
}

export function saveState(state) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage can be unavailable (private mode or full quota); the app still works in memory.
  }
}

/**
 * Validate imported JSON and return { tasks, notes }.
 * Accepts either a bare array of tasks or a backup object with a `tasks` array.
 * Throws an Error with a user-facing message when the file is unusable.
 */
export function parseImport(rawText) {
  let data
  try {
    data = JSON.parse(rawText)
  } catch {
    throw new Error('That file is not valid JSON. Please choose a backup exported from this app.')
  }

  let taskList
  let notes
  if (Array.isArray(data)) {
    taskList = data
  } else if (data && typeof data === 'object' && Array.isArray(data.tasks)) {
    taskList = data.tasks
    notes = typeof data.notes === 'string' ? data.notes.slice(0, MAX_NOTES) : undefined
  } else {
    throw new Error('No task list found. The backup should contain a "tasks" array.')
  }

  if (taskList.length > MAX_TASKS) {
    throw new Error(`That backup has too many tasks (limit is ${MAX_TASKS}).`)
  }

  const tasks = []
  for (let index = 0; index < taskList.length; index += 1) {
    const raw = taskList[index]
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error(`Task ${index + 1} is not a valid task object.`)
    }
    if (typeof raw.title !== 'string' || !raw.title.trim()) {
      throw new Error(`Task ${index + 1} is missing a title.`)
    }
    if (raw.dueDate && !isValidISODate(raw.dueDate)) {
      throw new Error(`Task ${index + 1} has an invalid due date.`)
    }
    if (raw.dueTime && !isValidTime(raw.dueTime)) {
      throw new Error(`Task ${index + 1} has an invalid due time.`)
    }
    const task = normalizeTask({ ...raw, id: undefined })
    if (!task) throw new Error(`Task ${index + 1} could not be read.`)
    tasks.push(task)
  }

  return { tasks, notes }
}

export function buildExport(state) {
  return {
    app: 'My Daily Planner',
    version: 2,
    exportedAt: new Date().toISOString(),
    tasks: state.tasks,
    notes: state.notes,
  }
}

export function countByFilter(tasks, filter) {
  const today = todayISO()
  switch (filter) {
    case 'today':
      return tasks.filter((task) => task.dueDate === today).length
    case 'completed':
      return tasks.filter((task) => task.completed).length
    case 'pending':
      return tasks.filter((task) => !task.completed).length
    default:
      return tasks.length
  }
}

/**
 * Apply the active tab, category, search term and sort. Completed tasks always
 * sit below unfinished ones so the next action stays visible.
 */
export function selectTasks(
  tasks,
  { filter = 'all', sort = 'priority', search = '', category = 'all' } = {},
) {
  const today = todayISO()
  const query = search.trim().toLowerCase()
  const filtered = tasks.filter((task) => {
    if (filter === 'today' && task.dueDate !== today) return false
    if (filter === 'completed' && !task.completed) return false
    if (filter === 'pending' && task.completed) return false
    if (category === 'uncategorized') {
      if (task.category) return false
    } else if (category !== 'all' && task.category !== category) {
      return false
    }
    if (query) {
      const matchesTitle = task.title.toLowerCase().includes(query)
      const matchesDescription = task.description.toLowerCase().includes(query)
      if (!matchesTitle && !matchesDescription) return false
    }
    return true
  })

  const priorityRank = { high: 0, medium: 1, low: 2 }
  const sorters = {
    priority: (a, b) =>
      priorityRank[a.priority] - priorityRank[b.priority] ||
      dateValue(a) - dateValue(b) ||
      a.createdAt.localeCompare(b.createdAt),
    date: (a, b) =>
      dateValue(a) - dateValue(b) || priorityRank[a.priority] - priorityRank[b.priority],
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  }

  return [...filtered].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1
    if (sort === 'priority' && !a.completed && !b.completed) {
      if (isOverdue(a) !== isOverdue(b)) return isOverdue(a) ? -1 : 1
    }
    return (sorters[sort] ?? sorters.priority)(a, b)
  })
}

function dateValue(task) {
  if (!task.dueDate) return Number.POSITIVE_INFINITY
  return new Date(`${task.dueDate}T${task.dueTime || '00:00'}`).getTime()
}
