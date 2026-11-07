import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { greetingForHour } from '../src/lib/date.js'

const BASE = 'http://127.0.0.1:3000'
const ART = path.resolve('artifacts')
fs.mkdirSync(ART, { recursive: true })

const today = new Date()
const iso = (d) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
const todayISO = iso(today)
const tomorrowISO = iso(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1))

const problems = []
const checks = []
function check(name, condition, extra = '') {
  if (condition) checks.push(`PASS ${name}`)
  else problems.push(`FAIL ${name}${extra ? ` — ${extra}` : ''}`)
}

const expectedGreetings = {
  0: 'Good night', 4: 'Good night', 5: 'Good morning', 11: 'Good morning',
  12: 'Good afternoon', 16: 'Good afternoon', 17: 'Good evening',
  20: 'Good evening', 21: 'Good night', 23: 'Good night',
}
const wrongGreetings = Object.entries(expectedGreetings).filter(
  ([hour, expected]) => greetingForHour(Number(hour)) !== expected,
)
check('Greeting ranges cover every boundary hour', wrongGreetings.length === 0)

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1280, height: 960 }, acceptDownloads: true })
const page = await context.newPage()

const consoleIssues = []
page.on('console', (msg) => {
  if (msg.type() === 'error' || /Warning:/i.test(msg.text())) {
    consoleIssues.push(`CONSOLE ${msg.type()}: ${msg.text()}`)
    problems.push(consoleIssues.at(-1))
  }
})
page.on('pageerror', (err) => {
  consoleIssues.push(`PAGEERROR: ${err.message}`)
  problems.push(consoleIssues.at(-1))
})

await page.goto(BASE, { waitUntil: 'networkidle' })
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'networkidle' })

const htmlTheme = () => page.evaluate(() => document.documentElement.dataset.theme ?? '')
const savedTheme = () => page.evaluate(() => localStorage.getItem('my-daily-planner:theme'))
const panelBackground = () =>
  page.locator('.tasks-panel').evaluate((el) => getComputedStyle(el).backgroundColor)
const go = async (view) => {
  await page.evaluate((next) => { window.location.hash = `#${next}` }, view)
  await page.waitForTimeout(120)
}
const sidebar = page.locator('.sidebar-nav')
const addTaskButton = () => page.getByRole('button', { name: 'Add task', exact: true })

check('Desktop sidebar is visible', await page.locator('.app-sidebar').isVisible())
check('Desktop hides the mobile tab bar', !(await page.locator('.bottom-nav').isVisible()))
check('Brand is visible on desktop', await page.locator('.brand-name').first().isVisible())
check('Dashboard greeting is shown', /Good (morning|afternoon|evening|night), friend/.test(await page.locator('.greeting').innerText()))
check('Today date is formatted', /\d{1,2} \w+ \d{4}/.test(await page.locator('.today-line').innerText()))
check('Home empty task state is shown', await page.getByText('Your day is a blank page').isVisible())
check('Focus timer starts at twenty-five minutes', (await page.locator('.timer-clock').first().innerText()) === '25:00')
check('Habit card shows four habits', (await page.locator('.habit-tile').count()) === 4)
const habitLabels = await page.locator('.habit-name').allInnerTexts()
check('Habit labels match the brief', ['Reading', 'Exercise', 'Drink Water', 'Meditation'].every((label) => habitLabels.includes(label)), habitLabels.join(' | '))

// Empty profile must show honest empty states rather than invented progress.
await go('profile')
check('Empty profile uses fallback-display initials', (await page.locator('.profile-avatar').innerText()).trim() === 'F')
check('Empty profile shows zero task totals', (await page.locator('.profile-metric').first().locator('strong').innerText()).replace(/\s+/g, ' ').trim() === '0 / 0')
check('Empty profile has no invented completion rate', (await page.locator('.profile-metric').nth(1).locator('strong').innerText()).trim() === '—')
check('Empty profile has no invented focus time', (await page.locator('.profile-metric', { hasText: 'Focus sessions' }).innerText()).includes('No sessions yet'))
check('Empty profile has no invented habit streak', (await page.locator('.profile-metric', { hasText: 'Best habit streak' }).innerText()).includes('Check in to begin'))
check('Empty profile earns no achievements', (await page.locator('.achievement.is-earned').count()) === 0)
check('Empty weekly overview is still accurate', (await page.locator('.profile-week-foot').innerText()).includes('0 of 0 tasks complete'))
await go('home')

// Theme
check('Defaults to light theme', (await htmlTheme()) === '')
check('Theme toggle offers dark mode', await page.getByRole('button', { name: 'Switch to dark mode' }).isVisible())
await page.getByRole('button', { name: 'Switch to dark mode' }).click()
await page.waitForTimeout(120)
check('Dark theme applied', (await htmlTheme()) === 'dark')
check('Dark preference saved', (await savedTheme()) === 'dark')
check('Native controls use dark color scheme', (await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)) === 'dark')
await go('tasks')
check('Task panel is dark in dark mode', (await panelBackground()) === 'rgb(23, 35, 28)', await panelBackground())
await addTaskButton().click()
const darkDialog = page.getByRole('dialog')
check('Dialog follows dark theme', (await darkDialog.evaluate((el) => getComputedStyle(el).backgroundColor)) === 'rgb(23, 35, 28)')
await page.getByRole('button', { name: 'Close dialog' }).click()
await page.reload({ waitUntil: 'networkidle' })
check('Dark theme persists after refresh', (await htmlTheme()) === 'dark')
await page.getByRole('button', { name: 'Switch to light mode' }).click()
await page.waitForTimeout(120)
check('Light theme restored', (await htmlTheme()) === '')
check('Light preference saved', (await savedTheme()) === 'light')
await go('home')

// Add tasks
await addTaskButton().click()
let dialog = page.getByRole('dialog')
check('Add dialog opens', await dialog.isVisible())
check('New tasks default to no category', (await dialog.getByLabel(/Category/).inputValue()) === '')
await dialog.getByRole('button', { name: 'Add task' }).click()
check('Empty title validation', await dialog.getByText('Please give your task a title.').isVisible())
await dialog.getByLabel(/Task title/).fill('Submit assignment')
await dialog.getByLabel(/Description/).fill('Database lab report for Sunday.')
await dialog.getByLabel('Due date').fill(todayISO)
await dialog.getByLabel(/Time/).fill('09:00')
await dialog.getByLabel(/Category/).selectOption('study')
await dialog.locator('.priority-option.priority-high').click()
await dialog.getByRole('button', { name: 'Add task' }).click()
await page.waitForTimeout(150)
check('Task appears on Home today list', (await page.locator('.today-task').count()) === 1)
check('Today task count copy updates', (await page.locator('.today-card .card-heading p').innerText()).includes('0 of 1 completed'))
check('Category is stored on the task', (await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:v1')).tasks[0].category)) === 'study')

async function addTask({ title, description, date, time, priority, category }) {
  await addTaskButton().click()
  const d = page.getByRole('dialog')
  await d.getByLabel(/Task title/).fill(title)
  if (description) await d.getByLabel(/Description/).fill(description)
  await d.getByLabel('Due date').fill(date)
  if (time) await d.getByLabel(/Time/).fill(time)
  if (category) await d.getByLabel(/Category/).selectOption(category)
  await d.locator(`.priority-option.priority-${priority}`).click()
  await d.getByRole('button', { name: 'Add task' }).click()
  await page.waitForTimeout(100)
}

await addTask({ title: 'Pay electricity bill', date: tomorrowISO, priority: 'medium', category: 'work' })
await addTask({ title: 'Morning walk', date: todayISO, priority: 'low', category: 'personal' })
await go('tasks')
check('All tasks view lists three tasks', (await page.locator('.task-card').count()) === 3)
check('Category badge is shown', (await page.locator('.task-card:has-text("Submit assignment") .category-chip').innerText()).trim() === 'Study')

// Complete + Home progress
await page.getByRole('checkbox', { name: 'Complete "Morning walk"' }).click()
check('Completed class is applied', (await page.locator('.task-card:has-text("Morning walk")').getAttribute('class')).includes('is-completed'))
await go('home')
check('Home shows completed count', (await page.locator('.today-card .card-heading p').innerText()).includes('1 of 2 completed'))
check('Home progress bar reports 50%', (await page.locator('.today-progress-track').getAttribute('aria-valuenow')) === '50')
check('Checked task has checked state on Home', (await page.getByRole('checkbox', { name: 'Mark "Morning walk" as incomplete' }).count()) === 1)
await go('tasks')

// Filters, search, sort
await page.getByRole('tab', { name: /^Today/ }).click()
check('Today filter shows two tasks', (await page.locator('.task-card').count()) === 2)
await page.getByRole('tab', { name: /^Completed/ }).click()
check('Completed filter shows one task', (await page.locator('.task-card').count()) === 1)
await page.getByRole('tab', { name: /^Pending/ }).click()
check('Pending filter shows two tasks', (await page.locator('.task-card').count()) === 2)
const firstPending = await page.locator('.task-card .task-title').first().innerText()
check('Priority sort puts High first', firstPending === 'Submit assignment', firstPending)
await page.getByRole('tab', { name: /^All/ }).click()

const search = page.getByLabel('Search tasks')
await search.fill('electricity')
await page.waitForTimeout(100)
check('Search matches task title', (await page.locator('.task-card').count()) === 1)
check('Search shows result count', (await page.locator('.section-subtitle').innerText()).includes('1 of 3 tasks shown'))
await search.fill('lab report')
await page.waitForTimeout(100)
check('Search matches description', (await page.locator('.task-card .task-title').innerText()).trim() === 'Submit assignment')
await search.fill('no such task')
await page.waitForTimeout(100)
check('No-results empty state', await page.getByText('No matching tasks').isVisible())
await page.getByRole('button', { name: 'Clear search and filters' }).click()
await page.waitForTimeout(100)
check('Clear filters restores all tasks', (await page.locator('.task-card').count()) === 3)
await search.fill('walk')
await page.getByRole('button', { name: 'Clear search' }).click()
check('Clear search button works', (await search.inputValue()) === '' && (await page.locator('.task-card').count()) === 3)

const category = page.getByLabel('Category', { exact: true })
await category.selectOption('study')
await page.waitForTimeout(100)
check('Category filter shows one task', (await page.locator('.task-card').count()) === 1)
await category.selectOption('all')
await search.fill('walk')
await category.selectOption('personal')
await page.waitForTimeout(100)
check('Search and category combine', (await page.locator('.task-card').count()) === 1)
await search.fill('')
await category.selectOption('all')
await page.waitForTimeout(80)
check('Manual filter reset restores all tasks', (await page.locator('.task-card').count()) === 3)

// Edit
await page.getByRole('button', { name: 'Edit "Pay electricity bill"' }).click()
const editDialog = page.getByRole('dialog')
check('Edit dialog prefilled', (await editDialog.getByLabel(/Task title/).inputValue()) === 'Pay electricity bill')
check('Edit category prefilled', (await editDialog.getByLabel(/Category/).inputValue()) === 'work')
await editDialog.getByLabel(/Task title/).fill('Pay electricity bill online')
await editDialog.getByLabel(/Category/).selectOption('shopping')
await editDialog.getByRole('button', { name: 'Save changes' }).click()
await page.waitForTimeout(120)
check('Edited title visible', await page.getByText('Pay electricity bill online').isVisible())
check('Edited category updated', (await page.locator('.task-card:has-text("Pay electricity bill online") .category-chip').innerText()).trim() === 'Shopping')

// Delete
await page.getByRole('button', { name: 'Delete "Pay electricity bill online"' }).click()
check('Delete confirmation shown', await page.getByRole('dialog').getByText('Delete this task?').isVisible())
await page.getByRole('button', { name: 'Cancel' }).click()
check('Cancel keeps task', (await page.locator('.task-card').count()) === 3)
await page.getByRole('button', { name: 'Delete "Pay electricity bill online"' }).click()
await page.getByRole('button', { name: 'Delete task' }).click()
await page.waitForTimeout(100)
check('Task deleted after confirmation', (await page.locator('.task-card').count()) === 2)

// Notes
await page.locator('.sidebar-link', { hasText: 'Quick Notes' }).click()
await page.locator('#quick-notes').fill('Buy rice and lentils on Friday.')
await page.waitForTimeout(250)
await page.reload({ waitUntil: 'networkidle' })
check('Notes route survives refresh', (await page.locator('.page-header h1').innerText()) === 'Quick notes')
check('Notes persist after refresh', (await page.locator('#quick-notes').inputValue()) === 'Buy rice and lentils on Friday.')
check('Tasks persist after refresh', (await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:v1')).tasks.length)) === 2)
check('Completed state persists', (await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:v1')).tasks.find((t) => t.title === 'Morning walk').completed)) === true)

// Backup
await page.locator('.sidebar-link', { hasText: 'Backup & Restore' }).click()
const downloadPromise = page.waitForEvent('download')
await page.getByRole('button', { name: 'Export data' }).click()
const download = await downloadPromise
const exportPath = path.join(ART, 'exported-backup.json')
await download.saveAs(exportPath)
const backup = JSON.parse(fs.readFileSync(exportPath, 'utf8'))
check('Export has two tasks', backup.tasks.length === 2)
check('Export includes notes', backup.notes === 'Buy rice and lentils on Friday.')
check('Export includes categories', backup.tasks.find((task) => task.title === 'Submit assignment')?.category === 'study')
check('Export filename is dated', /my-daily-planner-backup-\d{4}-\d{2}-\d{2}\.json/.test(download.suggestedFilename()))

const badPath = path.join(ART, 'bad-backup.json')
fs.writeFileSync(badPath, JSON.stringify({ tasks: [{ description: 'no title' }] }))
await page.locator('input[type=file]').setInputFiles(badPath)
await page.waitForTimeout(200)
check('Invalid import shows error', await page.getByText('Task 1 is missing a title.').isVisible())
await page.getByRole('button', { name: 'Dismiss import error' }).click()
check('Import error dismissed', (await page.getByText('Task 1 is missing a title.').count()) === 0)

await sidebar.getByRole('button', { name: 'Tasks', exact: true }).click()
await page.getByRole('button', { name: 'Clear all tasks' }).click()
check('Clear-all confirmation shown', await page.getByRole('dialog').getByText('Clear all tasks?').isVisible())
await page.getByRole('button', { name: 'Cancel' }).click()
check('Cancel keeps all tasks', (await page.locator('.task-card').count()) === 2)
await page.getByRole('button', { name: 'Clear all tasks' }).click()
await page.getByRole('dialog').getByRole('button', { name: 'Clear all tasks' }).click()
await page.waitForTimeout(150)
check('All tasks cleared', await page.getByText('Your day is a blank page').isVisible())

await page.locator('.sidebar-link', { hasText: 'Backup & Restore' }).click()
await page.locator('input[type=file]').setInputFiles(exportPath)
await page.waitForTimeout(200)
check('Import confirmation shown', await page.getByText('Replace your current data?').isVisible())
await page.getByRole('button', { name: 'Import and replace' }).click()
await page.waitForTimeout(200)
check('Import restores tasks', (await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:v1')).tasks.length)) === 2)
await go('notes')
check('Import restores notes', (await page.locator('#quick-notes').inputValue()) === 'Buy rice and lentils on Friday.')
await go('tasks')
check('Import restores category', (await page.locator('.task-card:has-text("Submit assignment") .category-chip').innerText()).trim() === 'Study')

// Habits
await go('home')
const reading = page.getByRole('checkbox', { name: 'Complete Reading for today' })
await reading.click()
await page.waitForTimeout(150)
check('Habit can be checked in', (await page.getByRole('checkbox', { name: 'Mark Reading for today' }).getAttribute('aria-checked')) === 'true')
check('Habit count updates', (await page.locator('.habits-card .card-heading p').innerText()).includes('1 of 4 checked in today'))
check('Habit persisted separately', (await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:habits:v1')).completions.reading.length)) === 1)
await page.reload({ waitUntil: 'networkidle' })
check('Habit survives refresh', (await page.getByRole('checkbox', { name: 'Mark Reading for today' }).getAttribute('aria-checked')) === 'true')
await go('stats')
check('Stats shows completed task metric', await page.locator('.metric-card', { hasText: 'Tasks completed' }).isVisible())
check('Stats shows focus metric', await page.locator('.metric-card', { hasText: 'Focus sessions today' }).isVisible())
check('Stats shows best habit streak', (await page.locator('.metric-card', { hasText: 'Best habit streak' }).innerText()).includes('1'))
check('Stats renders the weekly chart', (await page.locator('.week-chart-col').count()) === 7)
check('Stats lists habit check-ins', (await page.locator('.habit-summary-row').count()) === 4)
await go('home')

// Focus timer
await go('timer')
const clock = page.locator('.timer-clock')
check('Timer view starts at 25:00', (await clock.innerText()) === '25:00')
await page.getByRole('button', { name: 'Start', exact: true }).click()
await page.waitForTimeout(1200)
const runningClock = await clock.innerText()
check('Timer counts down after start', runningClock !== '25:00' && runningClock < '25:00', runningClock)
check('Timer shows focusing state', await page.getByText('Focusing now').isVisible())
await page.getByRole('button', { name: 'Pause' }).click()
await page.waitForTimeout(150)
check('Timer shows resume after pause', await page.getByRole('button', { name: 'Resume' }).isVisible())
check('Timer state persists in localStorage', (await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:focus:v1')).timer.state)) === 'paused')
await page.getByRole('button', { name: 'Resume' }).click()
await page.waitForTimeout(150)
check('Timer resumes', await page.getByRole('button', { name: 'Pause' }).isVisible())
await page.waitForTimeout(300)
await page.getByRole('button', { name: 'Reset timer' }).click()
await page.waitForTimeout(100)
check('Timer reset returns to 25:00', (await clock.innerText()) === '25:00')
check('Timer reset hides pause', (await page.getByRole('button', { name: 'Start', exact: true }).count()) === 1)

// Simulate an expired background session and restore it from the clock.
await page.evaluate(() => {
  localStorage.setItem('my-daily-planner:focus:v1', JSON.stringify({
    sessions: [],
    timer: { state: 'running', endAt: Date.now() - 2000, duration: 1500, sessionId: 'e2e-focus-session' },
  }))
  window.location.hash = '#timer'
})
await page.reload({ waitUntil: 'networkidle' })
check('Expired background session is reconciled', (await clock.innerText()) === '00:00')
check('Completed focus session is recorded', (await page.locator('.focus-session-count').innerText()).includes('1 today'))
check('Completed session saved', (await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:focus:v1')).sessions.length)) === 1)

// Calendar
await go('calendar')
check('Calendar route renders', (await page.locator('.page-header h1').innerText()) === 'Calendar')
check('Calendar renders a six-week grid', (await page.locator('.calendar-day').count()) === 42)
check('Calendar shows selected-day panel', await page.locator('.calendar-day-panel').isVisible())
await page.getByRole('button', { name: 'Next month' }).click()
await page.waitForTimeout(100)
check('Calendar month navigation works', await page.getByRole('button', { name: 'Previous month' }).isVisible())
await page.getByRole('button', { name: 'Previous month' }).click()
await page.waitForTimeout(100)

// Settings
await go('settings')
check('Settings displays name field', await page.getByLabel('Display name').isVisible())
const saveName = page.getByRole('button', { name: 'Save name' })
check('Name save is disabled until the field changes', await saveName.isDisabled())
await page.getByLabel('Display name').fill('Ari')
await page.waitForTimeout(100)
check(
  'Editing the name does not save on every keystroke',
  (await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:profile')).name)) !== 'Ari',
)
check('Name save becomes available after editing', await saveName.isEnabled())
await saveName.click()
await page.waitForTimeout(120)
check('Profile name persists after explicit save', (await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:profile')).name)) === 'Ari')
check('Greeting uses saved name', (await page.locator('.greeting').innerText()).includes('Ari'))
check('Save confirmation is announced', (await page.locator('.settings-save-status').innerText()).includes('Saved'))
check('Name save disables again once saved', await saveName.isDisabled())
await page.getByLabel('Display name').fill('Temporary name')
await page.getByRole('button', { name: 'Cancel', exact: true }).click()
check('Cancel restores the saved name', (await page.getByLabel('Display name').inputValue()) === 'Ari')
check('Cancel leaves stored profile untouched', (await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:profile')).name)) === 'Ari')

const darkChoice = page.locator('.theme-choice', { hasText: 'Dark' })
await darkChoice.click()
check('Settings theme choice applies dark', (await htmlTheme()) === 'dark')
check('Settings theme choice persists', (await savedTheme()) === 'dark')
await page.locator('.theme-choice', { hasText: 'Light' }).click()
await page.waitForTimeout(100)
check('Settings theme choice returns to light', (await savedTheme()) === 'light')

const timeFormatGroup = page.getByRole('group', { name: 'Time format' })
const weekStartGroup = page.getByRole('group', { name: 'Week starts on' })
await timeFormatGroup.getByRole('button', { name: '24-hour' }).click()
await page.waitForTimeout(100)
check('24-hour preference is saved', (await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:preferences:v1')).timeFormat)) === '24h')
check('24-hour choice is pressed', (await timeFormatGroup.getByRole('button', { name: '24-hour' }).getAttribute('aria-pressed')) === 'true')
await go('tasks')
const submitMeta = await page.locator('.task-card', { hasText: 'Submit assignment' }).locator('.task-meta').innerText()
check('Task times follow the 24-hour preference', submitMeta.includes('09:00') && !submitMeta.includes('AM'), submitMeta)
await go('settings')
await timeFormatGroup.getByRole('button', { name: '12-hour' }).click()
await page.waitForTimeout(100)
check('12-hour preference is saved', (await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:preferences:v1')).timeFormat)) === '12h')
await go('tasks')
const submitMeta12 = await page.locator('.task-card', { hasText: 'Submit assignment' }).locator('.task-meta').innerText()
check('Task times follow the 12-hour preference', submitMeta12.includes('9:00 AM'), submitMeta12)

await go('settings')
await weekStartGroup.getByRole('button', { name: 'Monday' }).click()
await page.waitForTimeout(100)
check('Monday week start is saved', (await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:preferences:v1')).weekStartsOn)) === 1)
await go('calendar')
check('Calendar honors a Monday week start', (await page.locator('.calendar-weekdays span').first().innerText()) === 'M')
await go('stats')
check('Weekly copy follows the week start', (await page.locator('.chart-card .chart-note').innerText()).includes('Mon to Sun'))
await go('settings')
await weekStartGroup.getByRole('button', { name: 'Sunday' }).click()
await page.waitForTimeout(100)
check('Sunday week start is saved', (await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:preferences:v1')).weekStartsOn)) === 0)

// Give Reading a historic four-day run so the profile's all-time best can be
// distinguished from its current one-day streak.
await page.evaluate(() => {
  const key = 'my-daily-planner:habits:v1'
  const habits = JSON.parse(localStorage.getItem(key))
  const dates = []
  for (let offset = 17; offset <= 20; offset += 1) {
    const day = new Date()
    day.setDate(day.getDate() - offset)
    dates.push(`${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`)
  }
  habits.completions.reading = [...new Set([...habits.completions.reading, ...dates])].sort()
  localStorage.setItem(key, JSON.stringify(habits))
})
await page.reload({ waitUntil: 'networkidle' })

// Profile statistics and achievements
await go('profile')
check('Profile route renders', (await page.locator('.page-header h1').innerText()) === 'Profile')
check('Profile avatar uses saved-name initials', (await page.locator('.profile-avatar').innerText()).trim() === 'A')
check('Profile hero shows the saved name', (await page.locator('.profile-hero h2').innerText()).trim() === 'Ari')
const taskTotals = await page.evaluate(() => {
  const tasks = JSON.parse(localStorage.getItem('my-daily-planner:v1')).tasks
  return { total: tasks.length, completed: tasks.filter((task) => task.completed).length }
})
const taskMetricValue = (await page.locator('.profile-metric', { hasText: 'Tasks complete' }).locator('strong').innerText()).replace(/\s+/g, ' ').trim()
check('Profile task total matches stored tasks', taskMetricValue === `${taskTotals.completed} / ${taskTotals.total}`, taskMetricValue)
const completionMetric = await page.locator('.profile-metric').nth(1).locator('strong').innerText()
check(
  'Profile completion rate matches stored tasks',
  completionMetric.trim() === `${Math.round((taskTotals.completed / taskTotals.total) * 100)}%`,
  completionMetric,
)
const sessionData = await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:focus:v1')).sessions)
check('Profile focus session count matches storage', (await page.locator('.profile-metric', { hasText: 'Focus sessions' }).locator('strong').innerText()).trim() === String(sessionData.length))
const focusMinutes = sessionData.reduce((total, session) => total + session.minutes, 0)
check('Profile total focus time matches storage', (await page.locator('.profile-metric', { hasText: 'Focus sessions' }).innerText()).includes(`${focusMinutes} min focused`))
const bestMetric = page.locator('.profile-metric', { hasText: 'Best habit streak' })
check('Profile shows the historic best streak, not the current one', (await bestMetric.locator('strong').innerText()).includes('4'))
check('Profile names the habit with the best streak', (await bestMetric.innerText()).includes('Reading'))
check('Weekly overview renders seven days', (await page.locator('.profile-week-day').count()) === 7)
const weekFoot = await page.locator('.profile-week-foot').innerText()
check('Weekly overview reports stored task totals', weekFoot.includes('1 of 2 tasks complete'), weekFoot)
check('Weekly overview reports stored focus time', weekFoot.includes(`${focusMinutes} min focus`), weekFoot)
const readingDays = await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:habits:v1')).completions.reading.length)
check('Achievements count only earned milestones', (await page.locator('.achievement.is-earned').count()) === 1)
check('Locked achievements show real progress', (await page.locator('.achievement', { hasText: 'Seven-day rhythm' }).innerText()).includes('4/7 days'))
check('Check-in achievement uses stored check-ins', (await page.locator('.achievement', { hasText: 'Thirty check-ins' }).innerText()).includes(`${readingDays}/30`))
check('Profile achievements summary is accurate', (await page.locator('.profile-achievements .status-pill').innerText()).includes('1/4'))
for (const [label, heading] of [
  ['Backup & restore', 'Backup & restore'],
  ['Settings', 'Settings'],
  ['Help & support', 'Help & support'],
]) {
  await page.locator('.profile-link', { hasText: label }).click()
  await page.waitForTimeout(100)
  check(`Profile shortcut opens ${heading}`, (await page.locator('.page-header h1').innerText()) === heading)
  await go('profile')
}

// Reset settings confirmation
await go('settings')
await darkChoice.click()
await timeFormatGroup.getByRole('button', { name: '24-hour' }).click()
await weekStartGroup.getByRole('button', { name: 'Monday' }).click()
await page.waitForTimeout(100)
await page.locator('.settings-reset-button').click()
let resetDialog = page.getByRole('dialog')
check('Reset settings asks for confirmation', await resetDialog.getByText('Reset settings?').isVisible())
await resetDialog.getByRole('button', { name: 'Cancel' }).click()
check('Cancel keeps settings unchanged', (await page.getByLabel('Display name').inputValue()) === 'Ari' && (await savedTheme()) === 'dark')
await page.locator('.settings-reset-button').click()
resetDialog = page.getByRole('dialog')
await resetDialog.getByRole('button', { name: 'Reset settings' }).click()
await page.waitForTimeout(150)
check('Reset clears the display name', (await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:profile')).name)) === '')
check('Reset restores default preferences', JSON.stringify(await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:preferences:v1')))) === JSON.stringify({ timeFormat: '12h', weekStartsOn: 0 }))
check('Reset restores the light theme', (await savedTheme()) === 'light')
check('Reset keeps all tasks', (await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:v1')).tasks.length)) === taskTotals.total)
check('Reset keeps habit history', (await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:habits:v1')).completions.reading.length)) === readingDays)
check('Reset keeps focus history', (await page.evaluate(() => JSON.parse(localStorage.getItem('my-daily-planner:focus:v1')).sessions.length)) === sessionData.length)
check('Reset explains that planner data is unchanged', (await page.locator('.settings-reset-status').innerText()).includes('unchanged'))

await go('help')
check('Help route renders', (await page.locator('.page-header h1').innerText()) === 'Help & support')
check('Help has FAQ items', (await page.locator('.faq-item').count()) >= 6)

// Drawer: open, navigate, close (hamburger is the mobile entry point)
await page.setViewportSize({ width: 390, height: 844 })
await page.waitForTimeout(200)
await page.getByRole('button', { name: 'Open menu' }).click()
const drawer = page.getByRole('dialog', { name: 'Menu' })
check('Hamburger opens the menu', await drawer.isVisible())
const drawerLabels = ['Dashboard', 'All Tasks', 'Calendar', 'Quick Notes', 'Progress Overview', 'Backup & Restore', 'Settings', 'Help & Support']
const drawerTexts = await drawer.locator('.drawer-link').allInnerTexts()
check('Menu has all eight destinations', drawerTexts.length === 8, drawerTexts.join(' | '))
check('Menu contains the expected labels', drawerLabels.every((label) => drawerTexts.includes(label)), drawerTexts.join(' | '))
await drawer.getByRole('button', { name: 'Calendar' }).click()
await page.waitForTimeout(100)
check('Drawer navigation opens Calendar', await page.locator('.calendar-grid').isVisible())
check('Drawer closes after navigation', (await page.getByRole('dialog', { name: 'Menu' }).count()) === 0)
await page.setViewportSize({ width: 1280, height: 960 })
await page.waitForTimeout(200)

// Notifications
await go('home')
await page.getByRole('button', { name: 'Notifications' }).click()
check('Notifications panel opens', await page.locator('.notification-panel').isVisible())
check('Notifications summarize tasks, habits and timer', (await page.locator('.notification-item').count()) === 3)
await page.locator('.notification-item').first().click()
await page.waitForTimeout(100)
check('Notification navigates to its destination', (await page.locator('.page-header h1').innerText()) === 'All tasks')
check('Notification panel closes after navigation', (await page.locator('.notification-panel').count()) === 0)

// Desktop filters layout
const desktopTabsFit = await page.evaluate(() => {
  const wrap = document.querySelector('.filter-tabs').getBoundingClientRect()
  return [...document.querySelectorAll('.filter-tab')].every((tab) => {
    const box = tab.getBoundingClientRect()
    return box.left >= wrap.left - 1 && box.right <= wrap.right + 1
  })
})
check('Filter tabs fit on desktop', desktopTabsFit)
const toolbarFits = await page.evaluate(() => {
  const panel = document.querySelector('.tasks-panel').getBoundingClientRect()
  return [...document.querySelectorAll('.search-field, .toolbar-controls, .filter-tabs')].every((el) => {
    const box = el.getBoundingClientRect()
    return box.left >= panel.left && box.right <= panel.right + 1
  })
})
check('Search and filter controls fit desktop panel', toolbarFits)
await go('home')
await page.getByRole('button', { name: 'Switch to dark mode' }).click()
await page.waitForTimeout(150)
await page.screenshot({ path: path.join(ART, 'dark-desktop.png'), fullPage: true })
check('Dark task card uses dark surface', (await page.locator('.today-card').evaluate((el) => getComputedStyle(el).backgroundColor)) === 'rgb(23, 35, 28)')
await page.getByRole('button', { name: 'Switch to light mode' }).click()
await page.waitForTimeout(150)
await page.screenshot({ path: path.join(ART, 'desktop.png'), fullPage: true })

// Mobile responsiveness and primary navigation
await page.setViewportSize({ width: 390, height: 844 })
await page.waitForTimeout(300)
check('No horizontal overflow on mobile', (await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0)
check('Bottom navigation is visible on mobile', await page.locator('.bottom-nav').isVisible())
check('Desktop sidebar is hidden on mobile', !(await page.locator('.app-sidebar').isVisible()))
check('Hamburger button is visible on mobile', await page.getByRole('button', { name: 'Open menu' }).isVisible())
const mobileNav = page.locator('.bottom-nav')
const navViews = [
  ['Tasks', 'All tasks'],
  ['Timer', 'Focus timer'],
  ['Stats', 'Small steps add up.'],
  ['Profile', 'Profile'],
  ['Home', 'Make today feel lighter.'],
]
for (const [label, heading] of navViews) {
  await mobileNav.getByRole('button', { name: label, exact: true }).click()
  await page.waitForTimeout(120)
  const mobileHeading = await page.locator('.app-main h1').first().innerText()
  check(`Bottom nav opens ${label}`, mobileHeading === heading, mobileHeading)
}
check('Five primary tabs are present', (await mobileNav.getByRole('button').count()) === 5)
check('Active tab is marked', (await mobileNav.locator('.bottom-nav-item.is-active').innerText()).includes('Home'))
check('Bottom nav has safe-area offset', (await mobileNav.evaluate((el) => getComputedStyle(el).bottom)).includes('px'))

// Mobile task creation and layout
await addTaskButton().click()
const mobileDialog = page.getByRole('dialog')
check('Add dialog fits mobile', (await mobileDialog.boundingBox()).width <= 390)
await mobileDialog.getByLabel(/Task title/).fill('Mobile errand')
await mobileDialog.getByRole('button', { name: 'Add task' }).click()
await page.waitForTimeout(120)
check('Task can be added on mobile', await page.getByText('Mobile errand', { exact: true }).first().isVisible())
check('Home task list fits mobile', (await page.locator('.today-task').count()) >= 1)
const tabsFitMobile = await page.evaluate(() => {
  const wrap = document.querySelector('.filter-tabs')
  if (!wrap) return true
  const bounds = wrap.getBoundingClientRect()
  return [...document.querySelectorAll('.filter-tab')].every((tab) => {
    const box = tab.getBoundingClientRect()
    return box.left >= bounds.left - 1 && box.right <= bounds.right + 1
  })
})
check('Filters fit on mobile', tabsFitMobile)

// Mobile drawer and theme
await page.getByRole('button', { name: 'Open menu' }).click()
check('Mobile drawer opens', await page.getByRole('dialog', { name: 'Menu' }).isVisible())
check('Drawer contains eight destinations', (await page.locator('.drawer-link').count()) === 8)
await page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: 'Close menu' }).click()
await page.getByRole('button', { name: 'Switch to dark mode' }).click()
await page.waitForTimeout(150)
check('Mobile dark mode applies', (await htmlTheme()) === 'dark')
await page.screenshot({ path: path.join(ART, 'dark-mobile.png'), fullPage: true })
await page.getByRole('button', { name: 'Switch to light mode' }).click()
await page.waitForTimeout(150)
await page.screenshot({ path: path.join(ART, 'mobile.png'), fullPage: true })

// Mobile secondary screens
for (const [view, title] of [['calendar', 'Calendar'], ['notes', 'Quick notes'], ['backup', 'Backup & restore'], ['settings', 'Settings'], ['help', 'Help & support']]) {
  await go(view)
  check(`Mobile ${view} route renders`, (await page.locator('.page-header h1').innerText()) === title)
  if (view === 'backup') {
    check('Mobile backup buttons fit', await page.getByRole('button', { name: 'Export data' }).isVisible())
  }
}
await go('calendar')
await page.screenshot({ path: path.join(ART, 'mobile-calendar.png'), fullPage: true })
await go('stats')
await page.screenshot({ path: path.join(ART, 'mobile-stats.png'), fullPage: true })
await go('tasks')
await page.screenshot({ path: path.join(ART, 'mobile-tasks.png'), fullPage: true })

// Legacy import without category
const seedPath = path.join(ART, 'legacy-backup.json')
fs.writeFileSync(seedPath, JSON.stringify({
  tasks: [{
    id: 'legacy-1',
    title: 'Legacy task without category',
    description: 'Created before categories existed.',
    dueDate: todayISO,
    dueTime: '',
    priority: 'medium',
    completed: false,
    createdAt: new Date().toISOString(),
  }],
  notes: 'Legacy notes',
}))
await go('backup')
await page.locator('input[type=file]').setInputFiles(seedPath)
await page.waitForTimeout(200)
await page.getByRole('button', { name: 'Import and replace' }).click()
await page.waitForTimeout(200)
await go('tasks')
check('Legacy task imports', await page.getByText('Legacy task without category').isVisible())
check('Legacy task has no category badge', (await page.locator('.task-card .category-chip').count()) === 0)
await page.getByLabel('Category', { exact: true }).selectOption('uncategorized')
await page.waitForTimeout(100)
check('No-category filter finds legacy task', (await page.locator('.task-card').count()) === 1)
await page.getByRole('button', { name: 'Edit "Legacy task without category"' }).click()
const legacyDialog = page.getByRole('dialog')
check('Legacy edit form has empty category', (await legacyDialog.getByLabel(/Category/).inputValue()) === '')
await legacyDialog.getByRole('button', { name: 'Cancel' }).click()
await page.reload({ waitUntil: 'networkidle' })
check('Legacy data loads after reload', await page.getByText('Legacy task without category').isVisible())

// Storage keys
const stored = await page.evaluate(() => localStorage.getItem('my-daily-planner:v1'))
check('Task storage key unchanged', Boolean(stored) && JSON.parse(stored).tasks.length === 1)
check('Theme stored under its own key', (await savedTheme()) === 'light')
check('Habit storage uses its own key', Boolean(await page.evaluate(() => localStorage.getItem('my-daily-planner:habits:v1'))))
check('Profile storage uses its own key', Boolean(await page.evaluate(() => localStorage.getItem('my-daily-planner:profile'))))
check('Focus storage uses its own key', Boolean(await page.evaluate(() => localStorage.getItem('my-daily-planner:focus:v1'))))

// Auto-updating greeting
const clockContext = await browser.newContext({ viewport: { width: 390, height: 844 } })
const clockPage = await clockContext.newPage()
await clockPage.clock.install({ time: new Date(2026, 10, 2, 11, 58, 0) })
await clockPage.goto(BASE, { waitUntil: 'networkidle' })
const greetingText = () => clockPage.locator('.greeting').innerText()
check('Clock at 11:58 shows Good morning', (await greetingText()).includes('Good morning'))
await clockPage.clock.fastForward(3 * 60 * 1000)
await clockPage.waitForTimeout(80)
check('Greeting updates at 12:01', (await greetingText()).includes('Good afternoon'))
await clockPage.clock.fastForward(5 * 60 * 60 * 1000)
await clockPage.waitForTimeout(80)
check('Greeting updates at 17:01', (await greetingText()).includes('Good evening'))
await clockPage.clock.fastForward(4 * 60 * 60 * 1000)
await clockPage.waitForTimeout(80)
check('Greeting updates at 21:01', (await greetingText()).includes('Good night'))
await clockContext.close()

check('No console errors or warnings', consoleIssues.length === 0, consoleIssues.join(' | '))

await browser.close()
fs.writeFileSync(path.join(ART, 'test-report.txt'), `${checks.join('\n')}\n\n${problems.length ? problems.join('\n') : 'No console errors or failed checks.'}\n`)
console.log(checks.join('\n'))
console.log('\n--- PROBLEMS ---')
console.log(problems.length ? problems.join('\n') : 'none')
if (problems.length) process.exitCode = 1
