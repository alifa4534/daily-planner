import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const BASE = 'http://127.0.0.1:3000'
const ART = path.resolve('artifacts')
fs.mkdirSync(ART, { recursive: true })

const checks = []
const problems = []
const consoleIssues = []
function check(name, condition, extra = '') {
  if (condition) checks.push(`PASS ${name}`)
  else problems.push(`FAIL ${name}${extra ? ` — ${extra}` : ''}`)
}

const now = new Date()
const iso = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
const withOffset = (offset) =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
const todayISO = iso(now)
const yesterdayISO = iso(withOffset(-1))
const overdueISO = iso(withOffset(-2))
const tomorrowISO = iso(withOffset(1))
const laterISO = iso(withOffset(2))
const longDate = (date) =>
  new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)

const STORAGE = 'my-daily-planner:v1'
const HABITS_KEY = 'my-daily-planner:habits:v1'
const FOCUS_KEY = 'my-daily-planner:focus:v1'
const PROFILE_KEY = 'my-daily-planner:profile'
const THEME_KEY = 'my-daily-planner:theme'
const PREFERENCES_KEY = 'my-daily-planner:preferences:v1'

function track(page, label) {
  page.on('console', (msg) => {
    if (msg.type() === 'error' || /Warning:/i.test(msg.text())) {
      const detail = `${label} CONSOLE ${msg.type()}: ${msg.text()}`
      consoleIssues.push(detail)
      problems.push(detail)
    }
  })
  page.on('pageerror', (error) => {
    const detail = `${label} PAGEERROR: ${error.message}`
    consoleIssues.push(detail)
    problems.push(detail)
  })
}

async function startPage(browser, contextOptions = {}) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 960 },
    acceptDownloads: true,
    ...contextOptions,
  })
  const page = await context.newPage()
  track(page, contextOptions.label ?? 'page')
  await page.goto(`${BASE}/#home`, { waitUntil: 'networkidle' })
  return { context, page }
}

async function clearPlanner(page) {
  await page.evaluate(() => localStorage.clear())
  await page.reload({ waitUntil: 'networkidle' })
}

async function go(page, view) {
  await page.evaluate((next) => {
    window.location.hash = `#${next}`
  }, view)
  await page.waitForTimeout(140)
}

const taskStore = (page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), STORAGE)

async function addTask(page, { title, description = '', date, time = '', priority = 'medium', category = '' }) {
  await page.getByRole('button', { name: 'Add task', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel(/Task title/).fill(title)
  if (description) await dialog.getByLabel(/Description/).fill(description)
  await dialog.getByLabel('Due date').fill(date)
  if (time) await dialog.getByLabel(/Time/).fill(time)
  if (category) await dialog.getByLabel(/Category/).selectOption(category)
  await dialog.locator(`.priority-option.priority-${priority}`).click()
  await dialog.getByRole('button', { name: 'Add task' }).click()
  await page.waitForTimeout(160)
}

const browser = await chromium.launch()

// ---------------------------------------------------------------------------
// Tasks, notes, backup, settings and shared persistence
// ---------------------------------------------------------------------------
const { context: mainContext, page: main } = await startPage(browser, { label: 'main' })
await clearPlanner(main)
await go(main, 'tasks')

await addTask(main, {
  title: 'Overdue lab',
  description: 'A deliberately overdue high-priority study task.',
  date: overdueISO,
  time: '09:00',
  priority: 'high',
  category: 'study',
})
await addTask(main, {
  title: 'Tomorrow report',
  description: 'A low-priority work task due tomorrow.',
  date: tomorrowISO,
  time: '16:30',
  priority: 'low',
  category: 'work',
})
await addTask(main, {
  title: 'Today call',
  description: 'A personal task due today without a time.',
  date: todayISO,
  priority: 'medium',
  category: 'personal',
})

check('Tasks: three tasks created through the dialog', (await main.locator('.task-card').count()) === 3)
let stored = await taskStore(main)
check('Tasks: all requested fields are stored', stored.tasks.every((task) => task.title && task.dueDate && task.priority && task.category))
check('Tasks: due time is stored', stored.tasks.find((task) => task.title === 'Overdue lab')?.dueTime === '09:00')
check('Tasks: category is stored', stored.tasks.find((task) => task.title === 'Today call')?.category === 'personal')

const overdueCard = main.locator('.task-card', { hasText: 'Overdue lab' })
check('Tasks: overdue task has overdue class', (await overdueCard.getAttribute('class')).includes('is-overdue'))
check('Tasks: overdue tag is shown', (await overdueCard.locator('.overdue-tag').textContent()).trim() === 'Overdue')
check('Tasks: overdue due chip uses danger styling', (await overdueCard.locator('.meta-overdue').count()) === 1)
const overdueMeta = await overdueCard.locator('.task-meta').innerText()
check('Tasks: due date and time are displayed', overdueMeta.includes('9:00 AM') && /(Yesterday|\d{1,2} \w+ \d{4})/.test(overdueMeta), overdueMeta)
check('Tasks: future task is not marked overdue', (await main.locator('.task-card', { hasText: 'Tomorrow report' }).getAttribute('class')).includes('is-overdue') === false)
check('Tasks: priority badge is rendered', (await overdueCard.locator('.priority-badge').innerText()).trim() === 'High')
check('Tasks: category badge is rendered', (await overdueCard.locator('.category-chip').innerText()).trim() === 'Study')

await main.getByRole('button', { name: 'Edit "Tomorrow report"' }).click()
let dialog = main.getByRole('dialog')
check('Tasks: edit form prefilled with due date', (await dialog.getByLabel('Due date').inputValue()) === tomorrowISO)
check('Tasks: edit form prefilled with time', (await dialog.getByLabel(/Time/).inputValue()) === '16:30')
check('Tasks: edit form prefilled with priority', (await dialog.locator('input[name="task-priority"]:checked').inputValue()) === 'low')
await dialog.getByLabel(/Task title/).fill('Tomorrow report final')
await dialog.getByLabel('Due date').fill(laterISO)
await dialog.getByLabel(/Time/).fill('14:45')
await dialog.locator('.priority-option.priority-high').click()
await dialog.getByLabel(/Category/).selectOption('shopping')
await dialog.getByRole('button', { name: 'Save changes' }).click()
await main.waitForTimeout(180)
stored = await taskStore(main)
const edited = stored.tasks.find((task) => task.title === 'Tomorrow report final')
check('Tasks: edit updates title', Boolean(edited))
check('Tasks: edit updates due date', edited?.dueDate === laterISO)
check('Tasks: edit updates due time', edited?.dueTime === '14:45')
check('Tasks: edit updates priority', edited?.priority === 'high')
check('Tasks: edit updates category', edited?.category === 'shopping')
check('Tasks: edited priority badge updates', (await main.locator('.task-card', { hasText: 'Tomorrow report final' }).locator('.priority-badge').innerText()).trim() === 'High')

await main.getByRole('checkbox', { name: 'Complete "Overdue lab"' }).click()
await main.waitForTimeout(120)
stored = await taskStore(main)
check('Tasks: complete updates storage', stored.tasks.find((task) => task.title === 'Overdue lab')?.completed === true)
check('Tasks: completed task is styled completed', (await overdueCard.getAttribute('class')).includes('is-completed'))
check('Tasks: completed task is no longer overdue', (await overdueCard.getAttribute('class')).includes('is-overdue') === false)
check('Tasks: overdue tag disappears when complete', (await overdueCard.locator('.overdue-tag').count()) === 0)
await main.getByRole('checkbox', { name: 'Mark "Overdue lab" as incomplete' }).click()
await main.waitForTimeout(120)
stored = await taskStore(main)
check('Tasks: reopen updates storage', stored.tasks.find((task) => task.title === 'Overdue lab')?.completed === false)
check('Tasks: overdue styling returns after reopen', (await overdueCard.getAttribute('class')).includes('is-overdue'))

const search = main.getByLabel('Search tasks')
await search.fill('lab')
await main.waitForTimeout(120)
check('Tasks: search filters by title', (await main.locator('.task-card').count()) === 1)
await search.fill('high-priority study')
await main.waitForTimeout(120)
check('Tasks: search filters by description', (await main.locator('.task-card .task-title').innerText()).trim() === 'Overdue lab')
await search.fill('')
await main.waitForTimeout(120)

await main.getByRole('tab', { name: /^Today/ }).click()
check('Tasks: today filter is accurate', (await main.locator('.task-card').count()) === 1)
await main.getByRole('tab', { name: /^Pending/ }).click()
check('Tasks: pending filter is accurate', (await main.locator('.task-card').count()) === 3)
await main.getByRole('tab', { name: /^Completed/ }).click()
check('Tasks: completed filter is empty after reopen', (await main.locator('.task-card').count()) === 0)
await main.getByRole('tab', { name: /^All/ }).click()

await main.getByLabel('Category', { exact: true }).selectOption('shopping')
await main.waitForTimeout(120)
check('Tasks: category filter is accurate', (await main.locator('.task-card').count()) === 1)
await main.getByLabel('Category', { exact: true }).selectOption('all')
await main.waitForTimeout(120)

await main.getByLabel('Sort by').selectOption('date')
await main.waitForTimeout(120)
const dateOrder = await main.locator('.task-card .task-title').allInnerTexts()
check('Tasks: due-date sort is chronological', dateOrder[0] === 'Overdue lab' && dateOrder.at(-1) === 'Tomorrow report final', dateOrder.join(' | '))
await main.getByLabel('Sort by').selectOption('newest')
await main.waitForTimeout(120)
check('Tasks: newest sort puts latest task first', (await main.locator('.task-card .task-title').first().innerText()) === 'Today call')
await main.getByLabel('Sort by').selectOption('priority')
await main.waitForTimeout(120)
check('Tasks: priority sort puts overdue high task first', (await main.locator('.task-card .task-title').first().innerText()) === 'Overdue lab')

await main.getByRole('checkbox', { name: 'Complete "Today call"' }).click()
await main.waitForTimeout(120)
await main.getByRole('tab', { name: /^Completed/ }).click()
await main.waitForTimeout(120)
check('Tasks: completed filter shows completed task', (await main.locator('.task-card').count()) === 1)
await main.getByRole('tab', { name: /^All/ }).click()

// Calendar uses the tasks just created.
await go(main, 'calendar')
check('Calendar: six-week grid is rendered', (await main.locator('.calendar-day').count()) === 42)
check('Calendar: selected day shows the task due today', (await main.locator('.calendar-day-panel .task-card', { hasText: 'Today call' }).count()) === 1)
check('Calendar: selected-day completion summary is accurate', (await main.locator('.calendar-day-panel .card-heading p').innerText()).includes('1 of 1 complete'))
await main.locator('.calendar-day').evaluateAll((elements, label) => {
  const target = elements.find((element) => element.getAttribute('aria-label')?.startsWith(label))
  target?.click()
}, longDate(withOffset(2)))
await main.waitForTimeout(160)
check('Calendar: clicking a date shows that day\'s task', (await main.locator('.calendar-day-panel .task-card', { hasText: 'Tomorrow report final' }).count()) === 1)
check('Calendar: task count is shown on the date button', (await main.locator('.calendar-day[aria-pressed="true"]').getAttribute('aria-label')).includes('1 tasks'))
await main.getByRole('button', { name: 'Jump to today' }).click()
await main.waitForTimeout(120)
check('Calendar: jump to today selects today', (await main.locator('.calendar-day-panel .card-heading h2').innerText()).includes(longDate(now)))
const monthBefore = await main.locator('.calendar-head h2').innerText()
await main.getByRole('button', { name: 'Next month' }).click()
await main.waitForTimeout(160)
check('Calendar: next month changes the visible month', (await main.locator('.calendar-head h2').innerText()) !== monthBefore)
await main.getByRole('button', { name: 'Previous month' }).click()
await main.waitForTimeout(160)
check('Calendar: previous month returns to the original month', (await main.locator('.calendar-head h2').innerText()) === monthBefore)

await main.evaluate((key) => {
  localStorage.setItem(key, JSON.stringify({ timeFormat: '12h', weekStartsOn: 0 }))
}, PREFERENCES_KEY)
await go(main, 'calendar')
await main.reload({ waitUntil: 'networkidle' })
let weekdayLabels = await main.locator('.calendar-weekdays span').allInnerTexts()
check('Calendar: Sunday week start uses Sunday first', weekdayLabels[0] === 'S' && weekdayLabels.at(-1) === 'S', weekdayLabels.join(''))
check('Calendar: Sunday week start aligns the grid to Sunday', (await main.locator('.calendar-day').first().getAttribute('aria-label')).startsWith('Sunday'))
await main.evaluate((key) => {
  localStorage.setItem(key, JSON.stringify({ timeFormat: '12h', weekStartsOn: 1 }))
}, PREFERENCES_KEY)
await main.reload({ waitUntil: 'networkidle' })
weekdayLabels = await main.locator('.calendar-weekdays span').allInnerTexts()
check('Calendar: Monday week start uses Monday first', weekdayLabels[0] === 'M' && weekdayLabels.at(-1) === 'S', weekdayLabels.join(''))
check('Calendar: Monday week start aligns the grid to Monday', (await main.locator('.calendar-day').first().getAttribute('aria-label')).startsWith('Monday'))

// Habits: daily reset, all four, undo and streak continuation.
await go(main, 'home')
await main.evaluate(({ key, yesterday }) => {
  localStorage.setItem(
    key,
    JSON.stringify({
      completions: {
        reading: [yesterday],
        exercise: [yesterday],
        water: [yesterday],
        meditation: [yesterday],
      },
    }),
  )
}, { key: HABITS_KEY, yesterday: yesterdayISO })
await main.reload({ waitUntil: 'networkidle' })
check('Habits: daily reset leaves today unchecked', (await main.locator('.habit-tile[aria-checked="true"]').count()) === 0)
check('Habits: all four habits are present', (await main.locator('.habit-tile').count()) === 4)
check('Habits: yesterday continues a one-day streak', (await main.locator('.habit-streak').allInnerTexts()).every((text) => text.includes('1 day')))
for (let index = 0; index < 4; index += 1) {
  await main.locator('.habit-tile').nth(index).click()
  await main.waitForTimeout(80)
}
check('Habits: all four can be checked in', (await main.locator('.habit-tile[aria-checked="true"]').count()) === 4)
check('Habits: all-four count updates', (await main.locator('.habits-card .card-heading p').innerText()).includes('4 of 4 checked in today'))
check('Habits: streak grows to two days', (await main.locator('.habit-streak').allInnerTexts()).every((text) => text.includes('2 days')))
const allFourHabits = await main.evaluate((key) => JSON.parse(localStorage.getItem(key)).completions, HABITS_KEY)
check('Habits: today\'s check-ins are stored for every habit', Object.values(allFourHabits).every((dates) => dates.includes(todayISO)))
await main.locator('.habit-tile').first().click()
await main.waitForTimeout(120)
check('Habits: undo reduces the count', (await main.locator('.habit-tile[aria-checked="true"]').count()) === 3)
check('Habits: undone habit keeps yesterday\'s streak', (await main.locator('.habit-streak').first().innerText()).includes('1 day'))
check('Habits: undo removes only today\'s check-in', (await main.evaluate((key) => JSON.parse(localStorage.getItem(key)).completions.reading.includes(new Date().toISOString().slice(0, 10)), HABITS_KEY)) === false)
await main.reload({ waitUntil: 'networkidle' })
check('Habits: check-in state survives refresh', (await main.locator('.habit-tile[aria-checked="true"]').count()) === 3)
await main.locator('.habit-tile').first().click()
await main.waitForTimeout(120)

// Notes: create, edit, delete, persist after refresh.
await go(main, 'notes')
const notes = main.locator('#quick-notes')
await notes.fill('First regression note.')
await main.waitForTimeout(300)
await main.reload({ waitUntil: 'networkidle' })
check('Notes: create persists after refresh', (await notes.inputValue()) === 'First regression note.')
await notes.fill('Edited regression note.')
await main.waitForTimeout(300)
await main.reload({ waitUntil: 'networkidle' })
check('Notes: edit persists after refresh', (await notes.inputValue()) === 'Edited regression note.')
await notes.fill('')
await main.waitForTimeout(300)
await main.reload({ waitUntil: 'networkidle' })
check('Notes: delete persists after refresh', (await notes.inputValue()) === '')
await notes.fill('Final regression note.')
await main.waitForTimeout(300)
check('Notes: final note is stored', (await taskStore(main)).notes === 'Final regression note.')

// Backup and safe rejection.
await go(main, 'backup')
const downloadPromise = main.waitForEvent('download')
await main.getByRole('button', { name: 'Export data' }).click()
const download = await downloadPromise
const exportPath = path.join(ART, 'final-regression-backup.json')
await download.saveAs(exportPath)
const backup = JSON.parse(fs.readFileSync(exportPath, 'utf8'))
check('Backup: export includes all tasks', backup.tasks.length === 3)
check('Backup: export includes notes', backup.notes === 'Final regression note.')
check('Backup: export includes app metadata', backup.app === 'My Daily Planner' && backup.version === 2)
check('Backup: export is dated JSON', /my-daily-planner-backup-\d{4}-\d{2}-\d{2}\.json/.test(download.suggestedFilename()))

const originalTasks = JSON.stringify((await taskStore(main)).tasks)
const originalNotes = (await taskStore(main)).notes
const malformedPath = path.join(ART, 'final-regression-malformed.json')
fs.writeFileSync(malformedPath, '{ "tasks": [')
await main.locator('input[type=file]').setInputFiles(malformedPath)
await main.waitForTimeout(260)
check('Backup: malformed JSON is rejected', await main.getByText(/not valid JSON/i).isVisible())
check('Backup: malformed import preserves tasks', JSON.stringify((await taskStore(main)).tasks) === originalTasks)
check('Backup: malformed import preserves notes', (await taskStore(main)).notes === originalNotes)
await main.getByRole('button', { name: 'Dismiss import error' }).click()

const invalidPath = path.join(ART, 'final-regression-invalid.json')
fs.writeFileSync(invalidPath, JSON.stringify({ tasks: [{ description: 'No title here' }] }))
await main.locator('input[type=file]').setInputFiles(invalidPath)
await main.waitForTimeout(260)
check('Backup: invalid task structure is rejected', await main.getByText('Task 1 is missing a title.').isVisible())
check('Backup: invalid structure preserves tasks', JSON.stringify((await taskStore(main)).tasks) === originalTasks)
check('Backup: invalid structure preserves notes', (await taskStore(main)).notes === originalNotes)
await main.getByRole('button', { name: 'Dismiss import error' }).click()

await go(main, 'notes')
await notes.fill('Changed after export.')
await main.waitForTimeout(300)
await go(main, 'backup')
await main.locator('input[type=file]').setInputFiles(exportPath)
await main.waitForTimeout(260)
check('Backup: valid import shows confirmation', await main.getByText('Replace your current data?').isVisible())
check('Backup: valid import does not change data before confirmation', (await taskStore(main)).notes === 'Changed after export.')
await main.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
check('Backup: cancelling import preserves current data', (await taskStore(main)).notes === 'Changed after export.')
await main.locator('input[type=file]').setInputFiles(exportPath)
await main.waitForTimeout(260)
await main.getByRole('button', { name: 'Import and replace' }).click()
await main.waitForTimeout(300)
check('Backup: valid import restores notes', (await taskStore(main)).notes === 'Final regression note.')
check('Backup: valid import restores tasks', (await taskStore(main)).tasks.length === 3)
await go(main, 'notes')
check('Backup: restored note is visible in the editor', (await notes.inputValue()) === 'Final regression note.')

// Settings, profile and shared persistence.
await go(main, 'settings')
await main.getByLabel('Display name').fill('Ari Khan')
await main.getByRole('button', { name: 'Save name' }).click()
await main.waitForTimeout(120)
await main.locator('.theme-choice', { hasText: 'Dark' }).click()
await main.getByRole('group', { name: 'Time format' }).getByRole('button', { name: '24-hour' }).click()
await main.getByRole('group', { name: 'Week starts on' }).getByRole('button', { name: 'Monday' }).click()
await main.waitForTimeout(150)
check('Settings: name is saved', (await main.evaluate((key) => JSON.parse(localStorage.getItem(key)).name, PROFILE_KEY)) === 'Ari Khan')
check('Settings: dark theme is saved', (await main.evaluate((key) => localStorage.getItem(key), THEME_KEY)) === 'dark')
check('Settings: 24-hour time is saved', (await main.evaluate((key) => JSON.parse(localStorage.getItem(key)).timeFormat, PREFERENCES_KEY)) === '24h')
check('Settings: Monday week start is saved', (await main.evaluate((key) => JSON.parse(localStorage.getItem(key)).weekStartsOn, PREFERENCES_KEY)) === 1)
await go(main, 'home')
check('Settings: display name is used in the greeting', (await main.locator('.greeting').innerText()).includes('Ari Khan'))
await go(main, 'tasks')
check('Settings: 24-hour time is reflected in tasks', (await main.locator('.task-card', { hasText: 'Tomorrow report final' }).locator('.task-meta').innerText()).includes('14:45'))
await go(main, 'calendar')
check('Settings: Monday week start is reflected in the calendar', (await main.locator('.calendar-weekdays span').first().innerText()) === 'M')

await go(main, 'profile')
check('Profile: saved name and initials are shown', (await main.locator('.profile-hero h2').innerText()).trim() === 'Ari Khan' && (await main.locator('.profile-avatar').innerText()).trim() === 'AK')
const profileTotals = await taskStore(main)
const completedCount = profileTotals.tasks.filter((task) => task.completed).length
check('Profile: task metric matches storage', (await main.locator('.profile-metric', { hasText: 'Tasks complete' }).locator('strong').innerText()).replace(/\s+/g, ' ').trim() === `${completedCount} / 3`)
check('Profile: completion rate matches storage', (await main.locator('.profile-metric').nth(1).locator('strong').innerText()).trim() === `${Math.round((completedCount / 3) * 100)}%`)
check('Profile: four achievements are listed', (await main.locator('.achievement').count()) === 4)
check('Profile: earned achievements are present', (await main.locator('.achievement.is-earned').count()) >= 1)
check('Profile: weekly overview has seven days', (await main.locator('.profile-week-day').count()) === 7)
check('Profile: habit streak reflects the two-day run', (await main.locator('.profile-metric', { hasText: 'Best habit streak' }).locator('strong').innerText()).includes('2'))

// Combined persistence after a real refresh.
await go(main, 'home')
await main.reload({ waitUntil: 'networkidle' })
stored = await taskStore(main)
const persistedHabits = await main.evaluate((key) => JSON.parse(localStorage.getItem(key)).completions, HABITS_KEY)
check('Persistence: tasks survive refresh', stored.tasks.length === 3)
check('Persistence: notes survive refresh', stored.notes === 'Final regression note.')
check('Persistence: all four habits survive refresh', Object.values(persistedHabits).every((dates) => dates.includes(todayISO)))
check('Persistence: theme survives refresh', (await main.evaluate(() => document.documentElement.dataset.theme)) === 'dark')
check('Persistence: name survives refresh', (await main.evaluate((key) => JSON.parse(localStorage.getItem(key)).name, PROFILE_KEY)) === 'Ari Khan')
check('Persistence: preferences survive refresh', JSON.stringify(await main.evaluate((key) => JSON.parse(localStorage.getItem(key)), PREFERENCES_KEY)) === JSON.stringify({ timeFormat: '24h', weekStartsOn: 1 }))

// Reset confirmation must not touch planner data.
await go(main, 'settings')
await main.locator('.settings-reset-button').click()
dialog = main.getByRole('dialog')
check('Settings: reset asks for confirmation', await dialog.getByText('Reset settings?').isVisible())
await dialog.getByRole('button', { name: 'Cancel' }).click()
check('Settings: cancelling reset keeps settings', (await main.evaluate((key) => localStorage.getItem(key), THEME_KEY)) === 'dark' && (await main.evaluate((key) => JSON.parse(localStorage.getItem(key)).name, PROFILE_KEY)) === 'Ari Khan')
await main.locator('.settings-reset-button').click()
await main.getByRole('dialog').getByRole('button', { name: 'Reset settings' }).click()
await main.waitForTimeout(180)
check('Settings: confirmed reset clears name', (await main.evaluate((key) => JSON.parse(localStorage.getItem(key)).name, PROFILE_KEY)) === '')
check('Settings: confirmed reset restores defaults', JSON.stringify(await main.evaluate((key) => JSON.parse(localStorage.getItem(key)), PREFERENCES_KEY)) === JSON.stringify({ timeFormat: '12h', weekStartsOn: 0 }))
check('Settings: confirmed reset restores light theme', (await main.evaluate((key) => localStorage.getItem(key), THEME_KEY)) === 'light')
check('Settings: reset preserves tasks', (await taskStore(main)).tasks.length === 3)
check('Settings: reset preserves notes', (await taskStore(main)).notes === 'Final regression note.')
check('Settings: reset preserves habits', Object.values(await main.evaluate((key) => JSON.parse(localStorage.getItem(key)).completions, HABITS_KEY)).every((dates) => dates.includes(todayISO)))

// Deleting is tested after backup and persistence so it cannot mask earlier coverage.
await go(main, 'tasks')
await main.getByRole('button', { name: 'Delete "Tomorrow report final"' }).click()
check('Tasks: delete confirmation is shown', await main.getByRole('dialog').getByText('Delete this task?').isVisible())
await main.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
check('Tasks: cancelling delete keeps the task', (await main.locator('.task-card').count()) === 3)
await main.getByRole('button', { name: 'Delete "Tomorrow report final"' }).click()
await main.getByRole('dialog').getByRole('button', { name: 'Delete task' }).click()
await main.waitForTimeout(180)
check('Tasks: confirmed delete removes the task', (await main.locator('.task-card').count()) === 2)
await main.reload({ waitUntil: 'networkidle' })
check('Tasks: deletion persists after refresh', (await main.locator('.task-card').count()) === 2)

// ---------------------------------------------------------------------------
// Focus timer completion and statistics, with a controllable clock
// ---------------------------------------------------------------------------
const focusContext = await browser.newContext({ viewport: { width: 1280, height: 960 } })
const focus = await focusContext.newPage()
track(focus, 'focus')
await focus.clock.install({ time: new Date(2026, 10, 5, 9, 0, 0) })
await focus.goto(`${BASE}/#timer`, { waitUntil: 'networkidle' })
await focus.evaluate(() => localStorage.clear())
await focus.reload({ waitUntil: 'networkidle' })
const focusClock = focus.locator('.timer-clock')
check('Focus: timer starts at 25:00', (await focusClock.innerText()) === '25:00')
await focus.getByRole('button', { name: 'Start', exact: true }).click()
await focus.clock.fastForward(10_000)
await focus.waitForTimeout(80)
check('Focus: start counts down', (await focusClock.innerText()) !== '25:00')
await focus.getByRole('button', { name: 'Pause' }).click()
await focus.waitForTimeout(100)
const pausedAt = await focusClock.innerText()
check('Focus: pause stops the clock', await focus.getByRole('button', { name: 'Resume' }).isVisible())
await focus.clock.fastForward(5_000)
await focus.waitForTimeout(80)
check('Focus: clock does not move while paused', (await focusClock.innerText()) === pausedAt)
await focus.getByRole('button', { name: 'Resume' }).click()
await focus.clock.fastForward(4_000)
await focus.waitForTimeout(80)
check('Focus: resume continues the countdown', (await focusClock.innerText()) !== pausedAt)
await focus.getByRole('button', { name: 'Reset timer' }).click()
await focus.waitForTimeout(100)
check('Focus: reset restores 25:00', (await focusClock.innerText()) === '25:00')
check('Focus: reset returns to start state', (await focus.getByRole('button', { name: 'Start', exact: true }).count()) === 1)
await focus.getByRole('button', { name: 'Start', exact: true }).click()
await focus.clock.fastForward(25 * 60 * 1000 + 2_000)
await focus.waitForTimeout(150)
check('Focus: a full session completes', (await focusClock.innerText()) === '00:00')
check('Focus: completion state is shown', await focus.getByText('Session complete', { exact: true }).isVisible())
check('Focus: session count updates', (await focus.locator('.focus-session-count').innerText()).includes('1 today'))
const focusState = await focus.evaluate((key) => JSON.parse(localStorage.getItem(key)), FOCUS_KEY)
check('Focus: completed session is stored with 25 minutes', focusState.sessions.length === 1 && focusState.sessions[0].minutes === 25)
await focus.reload({ waitUntil: 'networkidle' })
check('Persistence: focus session survives refresh', (await focus.locator('.focus-session-count').innerText()).includes('1 today') && (await focus.evaluate((key) => JSON.parse(localStorage.getItem(key)).sessions.length, FOCUS_KEY)) === 1)
await go(focus, 'stats')
check('Focus statistics: sessions-today metric updates', (await focus.locator('.metric-card', { hasText: 'Focus sessions today' }).locator('.metric-value').innerText()).trim() === '1')
check('Focus statistics: weekly focus minutes update', (await focus.locator('.metric-card', { hasText: 'Focus sessions today' }).innerText()).includes('25 minutes focused this week'))
await go(focus, 'profile')
check('Focus statistics: profile session count updates', (await focus.locator('.profile-metric', { hasText: 'Focus sessions' }).locator('strong').innerText()).trim() === '1')
check('Focus statistics: profile focus time updates', (await focus.locator('.profile-metric', { hasText: 'Focus sessions' }).innerText()).includes('25 min focused'))

// ---------------------------------------------------------------------------
// Navigation, browser back, drawer and shortcuts
// ---------------------------------------------------------------------------
const { context: navContext, page: nav } = await startPage(browser, {
  label: 'navigation',
  viewport: { width: 390, height: 844 },
})
await clearPlanner(nav)
const navCases = [
  ['Tasks', 'All tasks'],
  ['Timer', 'Focus timer'],
  ['Stats', 'Small steps add up.'],
  ['Profile', 'Profile'],
  ['Home', 'Make today feel lighter.'],
]
for (const [label, heading] of navCases) {
  await nav.locator('.bottom-nav').getByRole('button', { name: label, exact: true }).click()
  await nav.waitForTimeout(120)
  check(`Navigation: bottom tab opens ${label}`, (await nav.locator('.app-main h1').first().innerText()) === heading)
}
check('Navigation: five bottom tabs are present', (await nav.locator('.bottom-nav-item').count()) === 5)
await nav.locator('.bottom-nav').getByRole('button', { name: 'Tasks', exact: true }).click()
await nav.waitForTimeout(100)
await nav.goBack()
await nav.waitForTimeout(180)
check('Navigation: browser back returns to Home', (await nav.locator('.app-main h1').first().innerText()) === 'Make today feel lighter.')
await nav.getByRole('button', { name: 'Open menu' }).click()
const drawer = nav.getByRole('dialog', { name: 'Menu' })
check('Navigation: drawer opens with eight destinations', (await drawer.locator('.drawer-link').count()) === 8)
await drawer.getByRole('button', { name: 'Calendar' }).click()
await nav.waitForTimeout(140)
check('Navigation: drawer link opens Calendar', (await nav.locator('.page-header h1').innerText()) === 'Calendar')
check('Navigation: drawer closes after a link', (await nav.getByRole('dialog', { name: 'Menu' }).count()) === 0)
await go(nav, 'profile')
const shortcutCases = [
  ['Backup & restore', 'Backup & restore'],
  ['Settings', 'Settings'],
  ['Help & support', 'Help & support'],
]
for (const [label, heading] of shortcutCases) {
  await nav.locator('.profile-link', { hasText: label }).click()
  await nav.waitForTimeout(120)
  check(`Navigation: profile shortcut opens ${heading}`, (await nav.locator('.page-header h1').innerText()) === heading)
  await go(nav, 'profile')
}

// ---------------------------------------------------------------------------
// Responsive audit with realistic long content
// ---------------------------------------------------------------------------
const responsiveContext = await browser.newContext({ viewport: { width: 1280, height: 960 } })
const responsive = await responsiveContext.newPage()
track(responsive, 'responsive')
await responsive.addInitScript(
  ({ storage, habitsKey, focusKey, profileKey, themeKey, preferencesKey, today, tasks }) => {
    localStorage.setItem(storage, JSON.stringify({ tasks, notes: 'A long note for the responsive audit. '.repeat(12) }))
    localStorage.setItem(
      habitsKey,
      JSON.stringify({
        completions: {
          reading: [today],
          exercise: [today],
          water: [today],
          meditation: [today],
        },
      }),
    )
    localStorage.setItem(
      focusKey,
      JSON.stringify({
        sessions: [{ id: 'responsive-session', completedAt: `${today}T08:00:00.000Z`, minutes: 25 }],
        timer: null,
      }),
    )
    localStorage.setItem(profileKey, JSON.stringify({ name: 'Ari Khan' }))
    localStorage.setItem(themeKey, 'light')
    localStorage.setItem(preferencesKey, JSON.stringify({ timeFormat: '12h', weekStartsOn: 0 }))
  },
  {
    storage: STORAGE,
    habitsKey: HABITS_KEY,
    focusKey: FOCUS_KEY,
    profileKey: PROFILE_KEY,
    themeKey: THEME_KEY,
    preferencesKey: PREFERENCES_KEY,
    today: todayISO,
    tasks: [
      {
        id: 'responsive-1',
        title: 'A deliberately long task title that should wrap instead of being clipped on a narrow screen',
        description: 'A long description that checks card wrapping without causing horizontal scrolling. '.repeat(3),
        dueDate: todayISO,
        dueTime: '09:30',
        priority: 'high',
        category: 'study',
        completed: false,
        createdAt: '2026-11-01T09:00:00.000Z',
      },
      {
        id: 'responsive-2',
        title: 'Tomorrow follow-up',
        description: 'Short follow-up task.',
        dueDate: tomorrowISO,
        dueTime: '',
        priority: 'medium',
        category: 'work',
        completed: false,
        createdAt: '2026-11-02T09:00:00.000Z',
      },
      {
        id: 'responsive-3',
        title: 'Completed errand',
        description: '',
        dueDate: yesterdayISO,
        dueTime: '16:00',
        priority: 'low',
        category: 'shopping',
        completed: true,
        createdAt: '2026-11-03T09:00:00.000Z',
      },
    ],
  },
)
await responsive.goto(`${BASE}/#home`, { waitUntil: 'networkidle' })

const routes = ['home', 'tasks', 'calendar', 'notes', 'backup', 'stats', 'timer', 'settings', 'profile', 'help']
for (const width of [320, 390, 768, 1280]) {
  await responsive.setViewportSize({ width, height: width < 700 ? 844 : 960 })
  await responsive.waitForTimeout(140)
  for (const view of routes) {
    await go(responsive, view)
    const layout = await responsive.evaluate(() => {
      const root = document.documentElement
      const body = document.body
      const interactive = [
        ...document.querySelectorAll('button, a[href], select, input:not([type="hidden"]), [role="checkbox"]'),
      ].filter((element) => {
        const rect = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none' && style.opacity !== '0' && !element.closest('.skip-link') && !element.closest('.sr-only') && !element.matches('.visually-hidden-input')
      })
      const tooSmall = interactive
        .map((element) => {
          const rect = element.getBoundingClientRect()
          return {
            text: (element.getAttribute('aria-label') || element.textContent || element.tagName).trim().replace(/\s+/g, ' ').slice(0, 60),
            width: Math.round(rect.width * 10) / 10,
            height: Math.round(rect.height * 10) / 10,
          }
        })
        .filter((item) => item.width < 24 || item.height < 24)
      const clipped = [...document.querySelectorAll('main *')]
        .filter((element) => {
          if (element.children.length > 0) return false
          if (!(element.textContent ?? '').trim()) return false
          if (element.closest('.sr-only')) return false
          // Home intentionally truncates a task title to one line; the full text is editable.
          if (element.closest('.today-task-title')) return false
          const style = getComputedStyle(element)
          const overflowX = style.overflowX
          if (overflowX !== 'hidden' && overflowX !== 'clip' && style.textOverflow !== 'ellipsis') return false
          return element.scrollWidth > element.clientWidth + 1
        })
        .map((element) => (element.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 60))
      return {
        overflow: root.scrollWidth - window.innerWidth,
        bodyOverflow: body.scrollWidth - window.innerWidth,
        tooSmall,
        clipped,
      }
    })
    check(`Responsive ${width}px ${view}: no horizontal overflow`, layout.overflow <= 1 && layout.bodyOverflow <= 1, `${layout.overflow}px / ${layout.bodyOverflow}px`)
    check(`Responsive ${width}px ${view}: primary text is not clipped`, layout.clipped.length === 0, layout.clipped.join(' | '))
    if (width <= 390) {
      check(`Responsive ${width}px ${view}: touch targets are at least 24px`, layout.tooSmall.length === 0, layout.tooSmall.map((item) => `${item.text} ${item.width}x${item.height}`).join(' | '))
    }
  }
}

// Mobile drawer itself.
await responsive.setViewportSize({ width: 320, height: 844 })
await go(responsive, 'home')
await responsive.getByRole('button', { name: 'Open menu' }).click()
await responsive.waitForTimeout(350)
const responsiveDrawer = responsive.getByRole('dialog', { name: 'Menu' })
check('Responsive 320px: drawer opens without page overflow', await responsiveDrawer.isVisible() && (await responsive.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 1)
const drawerOverflow = await responsiveDrawer.evaluate((element) => element.scrollWidth - element.clientWidth)
check('Responsive 320px: drawer has no horizontal clipping', drawerOverflow <= 1, `${drawerOverflow}px`)
await responsiveDrawer.getByRole('button', { name: 'Close menu' }).click()

check('No application console errors or page exceptions', consoleIssues.length === 0, consoleIssues.join(' | '))

await browser.close()
const report = [
  ...checks,
  '',
  ...(problems.length ? problems : ['No failed checks.']),
]
fs.writeFileSync(path.join(ART, 'final-regression-report.txt'), `${report.join('\n')}\n`)
console.log(checks.join('\n'))
console.log('\n--- PROBLEMS ---')
console.log(problems.length ? problems.join('\n') : 'none')
console.log(`\nSUMMARY: ${checks.length} passed, ${problems.length} failed`)
if (problems.length) process.exitCode = 1
