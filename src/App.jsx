import { useEffect, useMemo, useRef, useState } from 'react'
import { StatsOverview } from './components/StatsOverview.jsx'
import { TasksPanel } from './components/TasksPanel.jsx'
import { WeeklyOverview } from './components/WeeklyOverview.jsx'
import { NotesPanel } from './components/NotesPanel.jsx'
import { DataPanel } from './components/DataPanel.jsx'
import { TaskFormDialog } from './components/TaskFormDialog.jsx'
import { ConfirmDialog } from './components/Modal.jsx'
import { ThemeToggle } from './components/ThemeToggle.jsx'
import { SunIcon } from './components/Icons.jsx'
import { formatLongDate, greetingForHour, todayISO } from './lib/date.js'
import {
  buildExport,
  countByFilter,
  createTask,
  loadState,
  parseImport,
  saveState,
  selectTasks,
} from './lib/tasks.js'
import { applyTheme, loadTheme, saveTheme } from './lib/theme.js'

const TOAST_DURATION = 4000

export default function App() {
  const initial = useRef(null)
  if (initial.current === null) initial.current = loadState()

  const [tasks, setTasks] = useState(initial.current.tasks)
  const [notes, setNotes] = useState(initial.current.notes)
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('priority')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [theme, setTheme] = useState(loadTheme)
  const [now, setNow] = useState(() => new Date())
  const [formTask, setFormTask] = useState(undefined) // undefined = closed, null = new, object = edit
  const [confirm, setConfirm] = useState(null)
  const [toast, setToast] = useState(null)
  const [importError, setImportError] = useState('')
  const [importPreview, setImportPreview] = useState(null)
  const toastTimer = useRef(null)

  const today = todayISO()

  useEffect(() => {
    saveState({ tasks, notes })
  }, [tasks, notes])

  useEffect(() => {
    applyTheme(theme)
    saveTheme(theme)
  }, [theme])

  // Keep the greeting and date correct while the app stays open. State only
  // changes when the hour or calendar day changes, so it is not a busy timer.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow((previous) => {
        const next = new Date()
        if (
          next.getHours() === previous.getHours() &&
          next.getDate() === previous.getDate() &&
          next.getMonth() === previous.getMonth() &&
          next.getFullYear() === previous.getFullYear()
        ) {
          return previous
        }
        return next
      })
    }, 30 * 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), TOAST_DURATION)
    return () => window.clearTimeout(toastTimer.current)
  }, [toast])

  const counts = useMemo(
    () => ({
      all: countByFilter(tasks, 'all'),
      today: countByFilter(tasks, 'today'),
      completed: countByFilter(tasks, 'completed'),
      pending: countByFilter(tasks, 'pending'),
    }),
    [tasks],
  )

  const visibleTasks = useMemo(
    () => selectTasks(tasks, { filter, sort, search, category }),
    [tasks, filter, sort, search, category],
  )
  const completedCount = counts.completed

  function showToast(message, tone = 'success') {
    setToast({ id: Date.now(), message, tone })
  }

  function handleSaveTask(values) {
    if (formTask) {
      setTasks((current) =>
        current.map((task) => (task.id === formTask.id ? { ...task, ...values } : task)),
      )
      showToast('Task updated')
    } else {
      const task = createTask(values)
      if (!task) {
        showToast('Please give your task a title.', 'error')
        return
      }
      setTasks((current) => [task, ...current])
      showToast('Task added')
    }
    setFormTask(undefined)
  }

  function handleToggle(id) {
    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, completed: !task.completed } : task)),
    )
  }

  function handleExport() {
    const payload = buildExport({ tasks, notes })
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `my-daily-planner-backup-${today}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    showToast(`Exported ${tasks.length} task${tasks.length === 1 ? '' : 's'}`)
  }

  async function handleImportFile(file) {
    setImportError('')
    if (file.size > 2 * 1024 * 1024) {
      setImportError('That file is larger than 2 MB, so it was not imported.')
      return
    }
    try {
      const text = await file.text()
      const parsed = parseImport(text)
      setImportPreview(parsed)
    } catch (error) {
      setImportError(error.message || 'That backup could not be read.')
    }
  }

  function applyImport() {
    if (!importPreview) return
    const { tasks: importedTasks, notes: importedNotes } = importPreview
    setTasks(importedTasks)
    if (typeof importedNotes === 'string') setNotes(importedNotes)
    setImportPreview(null)
    setFilter('all')
    setSearch('')
    setCategory('all')
    showToast(
      `Imported ${importedTasks.length} task${importedTasks.length === 1 ? '' : 's'}`,
    )
  }

  function requestDelete(task) {
    setConfirm({
      kind: 'delete',
      task,
      title: 'Delete this task?',
      message: `“${task.title}” will be removed from this browser. This cannot be undone.`,
      confirmLabel: 'Delete task',
    })
  }

  function requestClearAll() {
    setConfirm({
      kind: 'clear',
      title: 'Clear all tasks?',
      message: `All ${tasks.length} task${tasks.length === 1 ? '' : 's'} will be deleted from this browser. Export a backup first if you need a copy. This cannot be undone.`,
      confirmLabel: 'Clear all tasks',
    })
  }

  function handleConfirm() {
    if (!confirm) return
    if (confirm.kind === 'delete') {
      setTasks((current) => current.filter((task) => task.id !== confirm.task.id))
      showToast('Task deleted')
    } else if (confirm.kind === 'clear') {
      setTasks([])
      setFilter('all')
      setSearch('')
      setCategory('all')
      showToast('All tasks cleared')
    }
    setConfirm(null)
  }

  return (
    <div className="app">
      <div className="app-shell">
        <header className="app-header">
          <div className="brand-row">
            <div className="brand">
              <span className="brand-mark" aria-hidden="true">
                <SunIcon size={20} />
              </span>
              <span className="brand-name">My Daily Planner</span>
            </div>
            <div className="header-actions">
              <span className="local-badge">Saved in this browser</span>
              <ThemeToggle
                theme={theme}
                onToggle={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
              />
            </div>
          </div>

          <div className="greeting-block">
            <div>
              <p className="greeting">{greetingForHour(now.getHours())}</p>
              <h1>Let’s make today count.</h1>
              <p className="today-line">
                <span className="today-dot" aria-hidden="true" />
                {formatLongDate(now)}
              </p>
            </div>
            <div className="header-note">
              <p className="header-note-title">A calm place for your day</p>
              <p className="header-note-body">
                Plan a few tasks, finish what matters, and keep your notes close. Nothing leaves
                your device.
              </p>
            </div>
          </div>
        </header>

        <main>
          <StatsOverview
            total={counts.all}
            completed={completedCount}
            remaining={counts.pending}
            todayCount={counts.today}
          />

          <div className="content-grid">
            <div className="main-column">
              <TasksPanel
                tasks={visibleTasks}
                counts={counts}
                filter={filter}
                onFilterChange={setFilter}
                sort={sort}
                onSortChange={setSort}
                search={search}
                onSearchChange={setSearch}
                category={category}
                onCategoryChange={setCategory}
                onClearFilters={() => {
                  setSearch('')
                  setCategory('all')
                  setFilter('all')
                }}
                totalTasks={tasks.length}
                onAdd={() => setFormTask(null)}
                onToggle={handleToggle}
                onEdit={(task) => setFormTask(task)}
                onDelete={requestDelete}
                onClearAll={requestClearAll}
              />
            </div>

            <aside className="side-column">
              <WeeklyOverview tasks={tasks} />
              <NotesPanel notes={notes} onChange={setNotes} />
              <DataPanel
                onExport={handleExport}
                onImportFile={handleImportFile}
                importError={importError}
                onDismissError={() => setImportError('')}
              />
            </aside>
          </div>
        </main>

        <footer className="app-footer">
          <span>My Daily Planner</span>
          <span aria-hidden="true">·</span>
          <span>Your data stays in this browser (localStorage)</span>
        </footer>
      </div>

      {formTask !== undefined ? (
        <TaskFormDialog
          task={formTask}
          onSave={handleSaveTask}
          onClose={() => setFormTask(undefined)}
        />
      ) : null}

      {confirm ? (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          onConfirm={handleConfirm}
          onCancel={() => setConfirm(null)}
        />
      ) : null}

      {importPreview ? (
        <ConfirmDialog
          title="Replace your current data?"
          message={`This backup contains ${importPreview.tasks.length} task${
            importPreview.tasks.length === 1 ? '' : 's'
          }${typeof importPreview.notes === 'string' ? ' and notes' : ''}. Importing will replace your current tasks${
            typeof importPreview.notes === 'string' ? ' and notes' : ''
          } in this browser.`}
          confirmLabel="Import and replace"
          tone="primary"
          onConfirm={applyImport}
          onCancel={() => setImportPreview(null)}
        />
      ) : null}

      <div className="toast-stack" aria-live="polite" aria-atomic="true">
        {toast ? (
          <div key={toast.id} className={`toast toast-${toast.tone}`}>
            {toast.message}
          </div>
        ) : null}
      </div>

    </div>
  )
}
