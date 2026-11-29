import { useEffect, useMemo, useRef, useState } from 'react'
import { AppSidebar } from './components/AppSidebar.jsx'
import { BottomNav } from './components/BottomNav.jsx'
import { Drawer } from './components/Drawer.jsx'
import { TopBar } from './components/TopBar.jsx'
import { HomeView } from './components/HomeView.jsx'
import { TimerView } from './components/TimerView.jsx'
import { StatsView } from './components/StatsView.jsx'
import { ProfileView } from './components/ProfileView.jsx'
import { CalendarView } from './components/CalendarView.jsx'
import { NotesView } from './components/NotesView.jsx'
import { BackupView } from './components/BackupView.jsx'
import { SettingsView } from './components/SettingsView.jsx'
import { HelpView } from './components/HelpView.jsx'
import { LandingPage } from './components/LandingPage.jsx'
import { PageHeader } from './components/PageHeader.jsx'
import { TasksPanel } from './components/TasksPanel.jsx'
import { TaskFormDialog } from './components/TaskFormDialog.jsx'
import { ConfirmDialog } from './components/Modal.jsx'
import { CheckIcon, FlameIcon, TimerIcon } from './components/Icons.jsx'
import { VIEW_IDS } from './components/navigation.js'
import { toISODate } from './lib/date.js'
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
import {
  loadPreferences,
  resetPreferences,
  savePreferences as persistPreferences,
} from './lib/preferences.js'
import { displayName, initialsFor, loadProfile, saveProfile } from './lib/profile.js'
import {
  completedHabitsToday,
  loadHabits,
  saveHabits,
  toggleHabit,
} from './lib/habits.js'
import { useFocusTimer } from './hooks/useFocusTimer.js'

const TOAST_DURATION = 4000

/**
 * The public landing page lives at the bare URL. Any hash (including an
 * unrecognised one) opens the planner, so existing deep links keep working.
 */
function isLandingRoute() {
  if (typeof window === 'undefined') return true
  const hash = window.location.hash
  return hash === '' || hash === '#' || hash === '#/'
}

function viewFromHash() {
  if (typeof window === 'undefined') return 'home'
  const id = window.location.hash.replace(/^#\/?/, '')
  return VIEW_IDS.includes(id) ? id : 'home'
}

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
  const [preferences, setPreferences] = useState(loadPreferences)
  const [profile, setProfile] = useState(loadProfile)
  const [habits, setHabits] = useState(loadHabits)
  const [now, setNow] = useState(() => new Date())
  const [view, setView] = useState(viewFromHash)
  const [landing, setLanding] = useState(isLandingRoute)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [formTask, setFormTask] = useState(undefined)
  const [formDate, setFormDate] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [toast, setToast] = useState(null)
  const [importError, setImportError] = useState('')
  const [importPreview, setImportPreview] = useState(null)
  const toastTimer = useRef(null)
  const focus = useFocusTimer()

  const today = toISODate(now)
  const profileName = displayName(profile)
  const initials = initialsFor(profileName)

  useEffect(() => {
    saveState({ tasks, notes })
  }, [tasks, notes])

  useEffect(() => {
    applyTheme(theme)
    saveTheme(theme)
  }, [theme])

  useEffect(() => {
    saveProfile(profile)
  }, [profile])

  useEffect(() => {
    saveHabits(habits)
  }, [habits])

  // Keep the greeting and date correct while the app stays open.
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

  useEffect(() => {
    function syncView() {
      setView(viewFromHash())
      setLanding(isLandingRoute())
    }
    window.addEventListener('popstate', syncView)
    window.addEventListener('hashchange', syncView)
    return () => {
      window.removeEventListener('popstate', syncView)
      window.removeEventListener('hashchange', syncView)
    }
  }, [])

  useEffect(() => {
    if (!notificationsOpen) return undefined
    function onKeyDown(event) {
      if (event.key === 'Escape') setNotificationsOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [notificationsOpen])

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

  const todayTasks = useMemo(
    () => tasks.filter((task) => task.dueDate === today),
    [tasks, today],
  )
  const todayPending = todayTasks.filter((task) => !task.completed).length
  const habitsDone = completedHabitsToday(habits, today)
  const notifications = {
    hasUpdates: todayPending > 0 || focus.isRunning,
    items: [
      {
        id: 'tasks',
        icon: CheckIcon,
        tone: 'mint',
        title:
          todayPending === 0
            ? 'Today’s tasks are complete'
            : `${todayPending} task${todayPending === 1 ? '' : 's'} still open today`,
        body:
          todayTasks.length === 0
            ? 'Nothing is due today. Add one small thing when you are ready.'
            : `${todayTasks.length - todayPending} of ${todayTasks.length} tasks due today are complete.`,
        view: 'tasks',
      },
      {
        id: 'habits',
        icon: FlameIcon,
        tone: 'peach',
        title: `${habitsDone} of 4 habits checked in`,
        body:
          habitsDone === 4
            ? 'All four check-ins are done. A lovely bit of consistency.'
            : 'A gentle check-in is waiting on your dashboard.',
        view: 'home',
      },
      {
        id: 'focus',
        icon: TimerIcon,
        tone: 'lavender',
        title: focus.isRunning ? 'A focus session is running' : 'Your focus timer is ready',
        body: focus.isRunning
          ? `${focus.clock} remaining. The clock keeps time if you switch tabs.`
          : `${focus.sessionsToday} session${focus.sessionsToday === 1 ? '' : 's'} completed today.`,
        view: 'timer',
      },
    ],
  }

  function showToast(message, tone = 'success') {
    setToast({ id: Date.now(), message, tone })
  }

  function navigate(next) {
    if (!VIEW_IDS.includes(next)) return
    setView(next)
    setDrawerOpen(false)
    setNotificationsOpen(false)
    if (window.location.hash !== `#${next}`) {
      window.history.pushState({}, '', `#${next}`)
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  function openAdd(date = today) {
    setFormDate(date)
    setFormTask(null)
  }

  function openEdit(task) {
    setFormDate(null)
    setFormTask(task)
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
    setFormDate(null)
  }

  function handleToggle(id) {
    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, completed: !task.completed } : task)),
    )
  }

  function handleToggleHabit(id) {
    setHabits((current) => toggleHabit(current, id, today))
  }

  function updatePreferences(patch) {
    setPreferences((current) => persistPreferences({ ...current, ...patch }))
  }

  function handleSaveName(name) {
    const next = typeof name === 'string' ? name.trim().slice(0, 40) : ''
    setProfile({ name: next })
    showToast(next ? 'Name saved' : 'Display name cleared')
  }

  function handleResetSettings() {
    setProfile({ name: '' })
    setTheme('light')
    setPreferences(resetPreferences())
    showToast('Settings reset · your planner data is unchanged')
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
    showToast(`Imported ${importedTasks.length} task${importedTasks.length === 1 ? '' : 's'}`)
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

  const taskView = (
    <div className="tasks-view">
      <PageHeader
        eyebrow="Everything in one place"
        title="All tasks"
        subtitle="Search, sort and shape the list until today feels doable."
      />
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
        onAdd={() => openAdd(today)}
        onToggle={handleToggle}
        onEdit={openEdit}
        onDelete={requestDelete}
        onClearAll={requestClearAll}
      />
    </div>
  )

  if (landing) {
    return <LandingPage />
  }

  return (
    <div className="app">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <AppSidebar
        view={view}
        profileName={profileName}
        initials={initials}
        onNavigate={navigate}
      />

      <div className="app-frame">
        <TopBar
          now={now}
          profileName={profileName}
          theme={theme}
          onToggleTheme={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
          onOpenMenu={() => setDrawerOpen(true)}
          notifications={notifications}
          notificationsOpen={notificationsOpen}
          onToggleNotifications={() => setNotificationsOpen((open) => !open)}
          onCloseNotifications={() => setNotificationsOpen(false)}
          onNavigate={navigate}
        />

        <main id="main-content" className="app-main">
          <div className="view-enter" key={view}>
            {view === 'home' ? (
              <HomeView
                tasks={tasks}
                today={today}
                now={now}
                habits={habits}
                focus={focus}
                onToggleTask={handleToggle}
                onEditTask={openEdit}
                onAddTask={() => openAdd(today)}
                onViewTasks={() => navigate('tasks')}
                onToggleHabit={handleToggleHabit}
              />
            ) : null}
            {view === 'tasks' ? taskView : null}
            {view === 'timer' ? <TimerView focus={focus} /> : null}
            {view === 'stats' ? (
              <StatsView
                tasks={tasks}
                habits={habits}
                sessions={focus.sessions}
                today={today}
                now={now}
              />
            ) : null}
            {view === 'profile' ? (
              <ProfileView
                profileName={profileName}
                initials={initials}
                tasks={tasks}
                sessions={focus.sessions}
                habits={habits}
                today={today}
                onNavigate={navigate}
              />
            ) : null}
            {view === 'calendar' ? (
              <CalendarView
                tasks={tasks}
                today={today}
                onAdd={openAdd}
                onToggle={handleToggle}
                onEdit={openEdit}
                onDelete={requestDelete}
              />
            ) : null}
            {view === 'notes' ? <NotesView notes={notes} onChange={setNotes} /> : null}
            {view === 'backup' ? (
              <BackupView
                onExport={handleExport}
                onImportFile={handleImportFile}
                importError={importError}
                onDismissError={() => setImportError('')}
                taskCount={tasks.length}
                noteLength={notes.length}
              />
            ) : null}
            {view === 'settings' ? (
              <SettingsView
                profileName={profile.name}
                onSaveName={handleSaveName}
                theme={theme}
                onSetTheme={setTheme}
                preferences={preferences}
                onPreferencesChange={updatePreferences}
                onResetSettings={handleResetSettings}
              />
            ) : null}
            {view === 'help' ? <HelpView onNavigate={navigate} /> : null}
          </div>
        </main>

        <BottomNav view={view} onNavigate={navigate} />
      </div>

      <Drawer
        open={drawerOpen}
        view={view}
        profileName={profileName}
        initials={initials}
        onClose={() => setDrawerOpen(false)}
        onNavigate={navigate}
      />

      {formTask !== undefined ? (
        <TaskFormDialog
          task={formTask}
          defaultDate={formDate ?? today}
          onSave={handleSaveTask}
          onClose={() => {
            setFormTask(undefined)
            setFormDate(null)
          }}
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
