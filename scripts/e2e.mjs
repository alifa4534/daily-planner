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

// --- Greeting range boundaries (pure function, all 24 hours) ---
const expectedGreetings = {
  0: 'Good night',
  1: 'Good night',
  2: 'Good night',
  3: 'Good night',
  4: 'Good night',
  5: 'Good morning',
  6: 'Good morning',
  9: 'Good morning',
  11: 'Good morning',
  12: 'Good afternoon',
  13: 'Good afternoon',
  16: 'Good afternoon',
  17: 'Good evening',
  18: 'Good evening',
  20: 'Good evening',
  21: 'Good night',
  22: 'Good night',
  23: 'Good night',
}
const wrongGreetings = Object.entries(expectedGreetings).filter(
  ([hour, expected]) => greetingForHour(Number(hour)) !== expected,
)
check(
  'Greeting ranges cover every boundary hour',
  wrongGreetings.length === 0,
  wrongGreetings.map(([hour, expected]) => `${hour}h expected ${expected}`).join(', '),
)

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

check('Header app name visible', await page.getByText('My Daily Planner', { exact: true }).first().isVisible())
check('Empty state shown on first visit', await page.getByText('Your day is a blank page').isVisible())
check('Today date formatted', /\d{1,2} \w+ \d{4}/.test(await page.locator('.today-line').innerText()))

// --- Theme: default light, toggle, dark styling, persistence ---
check('Defaults to light theme', (await htmlTheme()) === '')
check('Theme toggle offers dark mode', await page.getByRole('button', { name: 'Switch to dark mode' }).isVisible())
await page.getByRole('button', { name: 'Switch to dark mode' }).click()
await page.waitForTimeout(120)
check('Dark theme applied', (await htmlTheme()) === 'dark')
check('Dark preference saved', (await savedTheme()) === 'dark')
check('Dark page uses dark surfaces', (await panelBackground()) === 'rgb(18, 29, 23)', await panelBackground())
check('Native controls use dark color scheme', (await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)) === 'dark')
check('Toggle offers light mode', await page.getByRole('button', { name: 'Switch to light mode' }).isVisible())

await page.getByRole('button', { name: 'Add task', exact: true }).click()
const darkDialog = page.getByRole('dialog')
check(
  'Dialog follows dark theme',
  (await darkDialog.evaluate((el) => getComputedStyle(el).backgroundColor)) === 'rgb(18, 29, 23)',
)
await page.getByRole('button', { name: 'Close dialog' }).click()
await page.reload({ waitUntil: 'networkidle' })
check('Dark theme persists after refresh', (await htmlTheme()) === 'dark')
await page.getByRole('button', { name: 'Switch to light mode' }).click()
await page.waitForTimeout(120)
check('Light theme restored', (await htmlTheme()) === '')
check('Light preference saved', (await savedTheme()) === 'light')

// --- Add tasks with categories ---
await page.getByRole('button', { name: 'Add task', exact: true }).click()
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
check('Task added and dialog closed', (await page.locator('.task-card').count()) === 1)
check('Total count updated', (await page.locator('.stat-card').first().innerText()).includes('1'))
check(
  'Category badge shown on task',
  (await page.locator('.task-card:has-text("Submit assignment") .category-chip').innerText()).trim() === 'Study',
)

async function addTask({ title, description, date, time, priority, category }) {
  await page.getByRole('button', { name: 'Add task', exact: true }).click()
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
check('Three tasks listed', (await page.locator('.task-card').count()) === 3)

// --- Toggle completion ---
await page.getByRole('checkbox', { name: 'Complete "Morning walk"' }).click()
check('Progress bar 33%', (await page.locator('.progress-percent').innerText()).trim() === '33%')
check('Completed count is 1', (await page.locator('.stat-card').nth(1).innerText()).includes('1'))
check('Remaining count is 2', (await page.locator('.stat-card').nth(2).innerText()).includes('2'))

// --- Filters ---
await page.getByRole('tab', { name: /^Today/ }).click()
check('Today filter shows 2 tasks', (await page.locator('.task-card').count()) === 2)
await page.getByRole('tab', { name: /^Completed/ }).click()
check('Completed filter shows 1 task', (await page.locator('.task-card').count()) === 1)
await page.getByRole('tab', { name: /^Pending/ }).click()
check('Pending filter shows 2 tasks', (await page.locator('.task-card').count()) === 2)
const firstPending = await page.locator('.task-card .task-title').first().innerText()
check('Priority sort puts High first', firstPending === 'Submit assignment', firstPending)
await page.getByRole('tab', { name: /^All/ }).click()

// --- Search ---
const search = page.getByLabel('Search tasks')
await search.fill('electricity')
await page.waitForTimeout(100)
check('Search matches task title', (await page.locator('.task-card').count()) === 1)
check('Search shows result count', (await page.locator('.section-subtitle').innerText()).includes('1 of 3 tasks shown'))
await search.fill('lab report')
await page.waitForTimeout(100)
check('Search matches task description', (await page.locator('.task-card').count()) === 1)
check(
  'Description match is the right task',
  (await page.locator('.task-card .task-title').innerText()).trim() === 'Submit assignment',
)
await search.fill('no such task')
await page.waitForTimeout(100)
check('No results empty state', await page.getByText('No matching tasks').isVisible())
await page.getByRole('button', { name: 'Clear search and filters' }).click()
await page.waitForTimeout(100)
check('Clear search and filters restores tasks', (await page.locator('.task-card').count()) === 3)
check('Search field cleared', (await search.inputValue()) === '')
await search.fill('walk')
await page.waitForTimeout(80)
await page.getByRole('button', { name: 'Clear search' }).click()
await page.waitForTimeout(80)
check('Clear search button works', (await page.locator('.task-card').count()) === 3 && (await search.inputValue()) === '')

// --- Category filter ---
const category = page.getByLabel('Category', { exact: true })
await category.selectOption('study')
await page.waitForTimeout(100)
check('Study category filter shows 1 task', (await page.locator('.task-card').count()) === 1)
check(
  'Category filter shows correct task',
  (await page.locator('.task-card .task-title').innerText()).trim() === 'Submit assignment',
)
await category.selectOption('shopping')
await page.waitForTimeout(100)
check('Empty category shows empty state', await page.getByText('No matching tasks').isVisible())
await page.getByRole('button', { name: 'Clear search and filters' }).click()
await page.waitForTimeout(80)
check('Clear filters resets category', (await category.inputValue()) === 'all')
await search.fill('walk')
await category.selectOption('personal')
await page.waitForTimeout(100)
check('Search and category combine', (await page.locator('.task-card').count()) === 1)
await category.selectOption('study')
await page.waitForTimeout(100)
check('Search and category conflict shows empty state', await page.getByText('No matching tasks').isVisible())
await page.getByRole('button', { name: 'Clear search and filters' }).click()
await page.waitForTimeout(80)
check('Combined filters clear', (await page.locator('.task-card').count()) === 3)

// --- Edit title and category ---
await page.getByRole('button', { name: 'Edit "Pay electricity bill"' }).click()
const editDialog = page.getByRole('dialog')
check('Edit dialog prefilled', (await editDialog.getByLabel(/Task title/).inputValue()) === 'Pay electricity bill')
check('Edit dialog prefilled category', (await editDialog.getByLabel(/Category/).inputValue()) === 'work')
await editDialog.getByLabel(/Task title/).fill('Pay electricity bill online')
await editDialog.getByLabel(/Category/).selectOption('shopping')
await editDialog.getByRole('button', { name: 'Save changes' }).click()
await page.waitForTimeout(120)
check('Edited title visible', await page.getByText('Pay electricity bill online').isVisible())
check(
  'Edited category badge updated',
  (await page.locator('.task-card:has-text("Pay electricity bill online") .category-chip').innerText()).trim() === 'Shopping',
)
await category.selectOption('shopping')
await page.waitForTimeout(100)
check('Edited task appears in new category', (await page.locator('.task-card').count()) === 1)
await category.selectOption('all')
await page.waitForTimeout(80)

// --- Delete with confirmation ---
await page.getByRole('button', { name: 'Delete "Pay electricity bill online"' }).click()
check('Delete confirmation shown', await page.getByRole('dialog').getByText('Delete this task?').isVisible())
await page.getByRole('button', { name: 'Cancel' }).click()
check('Cancel keeps task', (await page.locator('.task-card').count()) === 3)
await page.getByRole('button', { name: 'Delete "Pay electricity bill online"' }).click()
await page.getByRole('button', { name: 'Delete task' }).click()
await page.waitForTimeout(100)
check('Task deleted after confirm', (await page.locator('.task-card').count()) === 2)

// --- Notes + persistence ---
await page.locator('#quick-notes').fill('Buy rice and lentils on Friday.')
await page.waitForTimeout(200)
await page.reload({ waitUntil: 'networkidle' })
check('Tasks persist after refresh', (await page.locator('.task-card').count()) === 2)
check('Notes persist after refresh', (await page.locator('#quick-notes').inputValue()) === 'Buy rice and lentils on Friday.')
check('Completed state persists', (await page.getByRole('checkbox', { name: 'Mark "Morning walk" as incomplete' }).count()) === 1)
check(
  'Categories persist after refresh',
  (await page.locator('.task-card:has-text("Submit assignment") .category-chip').innerText()).trim() === 'Study',
)

// --- Export ---
const downloadPromise = page.waitForEvent('download')
await page.getByRole('button', { name: 'Export data' }).click()
const download = await downloadPromise
const exportPath = path.join(ART, 'exported-backup.json')
await download.saveAs(exportPath)
const backup = JSON.parse(fs.readFileSync(exportPath, 'utf8'))
check('Export has 2 tasks', backup.tasks.length === 2)
check('Export includes notes', backup.notes === 'Buy rice and lentils on Friday.')
check('Export includes categories', backup.tasks.find((task) => task.title === 'Submit assignment')?.category === 'study')
check('Export filename is dated', /my-daily-planner-backup-\d{4}-\d{2}-\d{2}\.json/.test(download.suggestedFilename()))

// --- Invalid import ---
const badPath = path.join(ART, 'bad-backup.json')
fs.writeFileSync(badPath, JSON.stringify({ tasks: [{ description: 'no title' }] }))
await page.locator('input[type=file]').setInputFiles(badPath)
await page.waitForTimeout(200)
check('Invalid import shows error', await page.getByText('Task 1 is missing a title.').isVisible())
await page.getByRole('button', { name: 'Dismiss import error' }).click()
check('Import error dismissed', (await page.getByText('Task 1 is missing a title.').count()) === 0)

// --- Clear all with confirmation ---
await page.getByRole('button', { name: 'Clear all tasks' }).click()
check('Clear-all confirmation shown', await page.getByRole('dialog').getByText('Clear all tasks?').isVisible())
await page.getByRole('button', { name: 'Cancel' }).click()
check('Cancel keeps all tasks', (await page.locator('.task-card').count()) === 2)
await page.getByRole('button', { name: 'Clear all tasks' }).click()
await page.getByRole('dialog').getByRole('button', { name: 'Clear all tasks' }).click()
await page.waitForTimeout(150)
check('All tasks cleared', await page.getByText('Your day is a blank page').isVisible())

// --- Valid import ---
await page.locator('input[type=file]').setInputFiles(exportPath)
await page.waitForTimeout(200)
check('Import confirmation shown', await page.getByText('Replace your current data?').isVisible())
await page.getByRole('button', { name: 'Import and replace' }).click()
await page.waitForTimeout(200)
check('Import restores tasks', (await page.locator('.task-card').count()) === 2)
check('Import restores notes', (await page.locator('#quick-notes').inputValue()) === 'Buy rice and lentils on Friday.')
check(
  'Import restores categories',
  (await page.locator('.task-card:has-text("Submit assignment") .category-chip').innerText()).trim() === 'Study',
)

// --- Desktop screenshots + theme review ---
const desktopTabsFit = await page.evaluate(() => {
  const wrap = document.querySelector('.filter-tabs').getBoundingClientRect()
  return [...document.querySelectorAll('.filter-tab')].every((tab) => {
    const box = tab.getBoundingClientRect()
    return box.left >= wrap.left - 1 && box.right <= wrap.right + 1
  })
})
check('All filter tabs fit without clipping on desktop', desktopTabsFit)
const toolbarFits = await page.evaluate(() => {
  const panel = document.querySelector('.tasks-panel').getBoundingClientRect()
  return [...document.querySelectorAll('.search-field, .toolbar-controls, .filter-tabs')].every((el) => {
    const box = el.getBoundingClientRect()
    return box.left >= panel.left && box.right <= panel.right + 1
  })
})
check('Search and filter controls fit the panel on desktop', toolbarFits)
await page.getByRole('button', { name: 'Switch to dark mode' }).click()
await page.waitForTimeout(150)
await page.screenshot({ path: path.join(ART, 'dark-desktop.png'), fullPage: true })
check('Dark task card uses dark surface', (await page.locator('.task-card').first().evaluate((el) => getComputedStyle(el).backgroundColor)) === 'rgb(18, 29, 23)')
await page.getByRole('button', { name: 'Switch to light mode' }).click()
await page.waitForTimeout(150)
await page.screenshot({ path: path.join(ART, 'desktop.png'), fullPage: true })

// --- Mobile layout (including category controls) ---
await page.setViewportSize({ width: 390, height: 844 })
await page.waitForTimeout(300)
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
check('No horizontal overflow on mobile', overflow <= 0, `overflow=${overflow}px`)
check('Filter tabs visible on mobile', await page.getByRole('tab', { name: /^All/ }).isVisible())
check('Search visible on mobile', await page.getByLabel('Search tasks').isVisible())
check('Category filter visible on mobile', await page.getByLabel('Category', { exact: true }).isVisible())
const tabsFit = await page.evaluate(() => {
  const wrap = document.querySelector('.filter-tabs').getBoundingClientRect()
  return [...document.querySelectorAll('.filter-tab')].every((tab) => {
    const box = tab.getBoundingClientRect()
    return box.left >= wrap.left - 1 && box.right <= wrap.right + 1
  })
})
check('All filter tabs fit without clipping on mobile', tabsFit)
const mobileToolbarFits = await page.evaluate(() => {
  const panel = document.querySelector('.tasks-panel').getBoundingClientRect()
  return [...document.querySelectorAll('.search-field, .toolbar-controls')].every((el) => {
    const box = el.getBoundingClientRect()
    return box.left >= panel.left - 1 && box.right <= panel.right + 1
  })
})
check('Search and category controls fit the mobile panel', mobileToolbarFits)
await page.getByRole('button', { name: 'Add task', exact: true }).click()
const mobileDialog = page.getByRole('dialog')
check('Add dialog fits mobile', (await mobileDialog.boundingBox()).width <= 390)
await page.getByRole('button', { name: 'Close dialog' }).click()
await page.locator('#task-search').fill('assignment')
await page.waitForTimeout(100)
check('Search works on mobile', (await page.locator('.task-card').count()) === 1)
await page.getByRole('button', { name: 'Clear search' }).click()
await page.getByRole('button', { name: 'Switch to dark mode' }).click()
await page.waitForTimeout(150)
await page.screenshot({ path: path.join(ART, 'dark-mobile.png'), fullPage: true })
await page.getByRole('button', { name: 'Switch to light mode' }).click()
await page.waitForTimeout(150)
await page.screenshot({ path: path.join(ART, 'mobile.png'), fullPage: true })

// --- Storage keys ---
const stored = await page.evaluate(() => localStorage.getItem('my-daily-planner:v1'))
check('Task storage key unchanged', Boolean(stored) && JSON.parse(stored).tasks.length === 2)
check('Theme stored under its own key', (await savedTheme()) === 'light')

// --- Old backups / legacy tasks without a category ---
const seedPath = path.join(ART, 'legacy-backup.json')
const nowIso = new Date().toISOString()
fs.writeFileSync(
  seedPath,
  JSON.stringify({
    tasks: [
      {
        id: 'legacy-1',
        title: 'Legacy task without category',
        description: 'Created before categories existed.',
        dueDate: todayISO,
        dueTime: '',
        priority: 'medium',
        completed: false,
        createdAt: nowIso,
      },
    ],
    notes: 'Legacy notes',
  }),
)
await page.locator('input[type=file]').setInputFiles(seedPath)
await page.waitForTimeout(200)
await page.getByRole('button', { name: 'Import and replace' }).click()
await page.waitForTimeout(200)
check('Legacy task without category imports', await page.getByText('Legacy task without category').isVisible())
check(
  'Legacy task shows no category badge',
  (await page.locator('.task-card .category-chip').count()) === 0,
)
await page.getByLabel('Category', { exact: true }).selectOption('uncategorized')
await page.waitForTimeout(100)
check('No-category filter finds legacy task', (await page.locator('.task-card').count()) === 1)
await page.getByRole('button', { name: 'Edit "Legacy task without category"' }).click()
const legacyDialog = page.getByRole('dialog')
check('Legacy task edit form has empty category', (await legacyDialog.getByLabel(/Category/).inputValue()) === '')
await legacyDialog.getByRole('button', { name: 'Cancel' }).click()
await page.reload({ waitUntil: 'networkidle' })
check('Legacy data still loads after reload', await page.getByText('Legacy task without category').isVisible())
check('Theme preference survives legacy data reload', (await htmlTheme()) === '')

// --- Greeting auto-updates with the device clock ---
const clockContext = await browser.newContext({ viewport: { width: 390, height: 844 } })
const clockPage = await clockContext.newPage()
await clockPage.clock.install({ time: new Date(2026, 10, 2, 11, 58, 0) })
await clockPage.goto(BASE, { waitUntil: 'networkidle' })
const greetingText = () => clockPage.locator('.greeting').innerText()
check('Clock at 11:58 shows Good morning', (await greetingText()) === 'Good morning')
await clockPage.clock.fastForward(3 * 60 * 1000)
await clockPage.waitForTimeout(80)
check('Greeting updates automatically at 12:01', (await greetingText()) === 'Good afternoon')
await clockPage.clock.fastForward(5 * 60 * 60 * 1000)
await clockPage.waitForTimeout(80)
check('Greeting updates automatically at 17:01', (await greetingText()) === 'Good evening')
await clockPage.clock.fastForward(4 * 60 * 60 * 1000)
await clockPage.waitForTimeout(80)
check('Greeting updates automatically at 21:01', (await greetingText()) === 'Good night')
await clockPage.clock.fastForward(8 * 60 * 60 * 1000)
await clockPage.waitForTimeout(80)
check('Greeting returns to Good morning at 05:01', (await greetingText()) === 'Good morning')
await clockContext.close()

await browser.close()

fs.writeFileSync(
  path.join(ART, 'test-report.txt'),
  `${checks.join('\n')}\n\n${problems.length ? problems.join('\n') : 'No console errors or failed checks.'}\n`,
)
console.log(checks.join('\n'))
console.log('\n--- PROBLEMS ---')
console.log(problems.length ? problems.join('\n') : 'none')
if (problems.length) process.exitCode = 1
