import { PageHeader } from './PageHeader.jsx'
import {
  ChartIcon,
  CheckIcon,
  ChevronRightIcon,
  DownloadIcon,
  FlameIcon,
  HelpIcon,
  SettingsIcon,
  SparkleIcon,
  TimerIcon,
} from './Icons.jsx'
import {
  HABITS,
  habitBestStreak,
  perfectHabitDays,
  totalHabitCheckIns,
} from '../lib/habits.js'
import { getWeekDays, parseISODate } from '../lib/date.js'
import {
  focusWeekMinutes,
  formatFocusDuration,
  totalFocusMinutes,
} from '../lib/focus.js'

export function ProfileView({
  profileName,
  initials,
  tasks,
  sessions,
  habits,
  today,
  onNavigate,
}) {
  const total = tasks.length
  const completed = tasks.filter((task) => task.completed).length
  const pending = total - completed
  const completionRate = total === 0 ? null : Math.round((completed / total) * 100)
  const todayTasks = tasks.filter((task) => task.dueDate === today)
  const todayDone = todayTasks.filter((task) => task.completed).length

  const totalFocus = totalFocusMinutes(sessions)
  const bestHabit = HABITS.reduce(
    (best, habit) => {
      const days = habitBestStreak(habits, habit.id)
      return days > best.days ? { label: habit.label, days } : best
    },
    { label: '', days: 0 },
  )

  const checkIns = totalHabitCheckIns(habits)
  const fullDays = perfectHabitDays(habits)
  const weekDays = getWeekDays(parseISODate(today) ?? new Date())
  const weekTasks = tasks.filter((task) => weekDays.some((day) => day.iso === task.dueDate))
  const weekDone = weekTasks.filter((task) => task.completed).length
  const weekFocus = focusWeekMinutes(sessions, weekDays)
  const weekPeak = Math.max(1, ...weekDays.map((day) => tasks.filter((task) => task.dueDate === day.iso).length))

  const achievements = [
    {
      id: 'first',
      label: 'First check-in',
      detail: 'Check in any habit once',
      icon: SparkleIcon,
      earned: checkIns >= 1,
      progress: checkIns >= 1 ? 100 : 0,
      state: checkIns >= 1 ? 'Earned' : '0/1',
    },
    {
      id: 'seven',
      label: 'Seven-day rhythm',
      detail: 'Build a 7-day streak in any habit',
      icon: FlameIcon,
      earned: bestHabit.days >= 7,
      progress: Math.min(bestHabit.days, 7) * (100 / 7),
      state: bestHabit.days >= 7 ? 'Earned' : `${Math.min(bestHabit.days, 7)}/7 days`,
    },
    {
      id: 'full-day',
      label: 'A full day',
      detail: 'Complete all four habits on one day',
      icon: CheckIcon,
      earned: fullDays >= 1,
      progress: fullDays >= 1 ? 100 : 0,
      state: fullDays >= 1 ? 'Earned' : '0 days',
    },
    {
      id: 'thirty',
      label: 'Thirty check-ins',
      detail: 'Reach 30 check-ins across your habits',
      icon: TimerIcon,
      earned: checkIns >= 30,
      progress: Math.min(checkIns, 30) * (100 / 30),
      state: checkIns >= 30 ? 'Earned' : `${Math.min(checkIns, 30)}/30`,
    },
  ]
  const earnedAchievements = achievements.filter((achievement) => achievement.earned).length

  return (
    <div className="profile-view">
      <PageHeader
        eyebrow="Your space"
        title="Profile"
        subtitle="A local identity for your planner. Nothing here leaves your device."
      />

      <section className="profile-hero card">
        <span className="profile-avatar" aria-hidden="true">
          {initials}
        </span>
        <div className="profile-hero-copy">
          <p className="eyebrow">Local profile</p>
          <h2>{profileName}</h2>
          <p>Saved in this browser. Change your name in Settings.</p>
          <span className="status-pill"><span className="status-dot" /> Private on this device</span>
        </div>
        <button
          type="button"
          className="icon-button profile-settings-button"
          onClick={() => onNavigate('settings')}
          aria-label="Open settings"
        >
          <SettingsIcon size={19} />
        </button>
      </section>

      <section className="profile-metrics" aria-label="Your productivity statistics">
        <article className="profile-metric card">
          <div className="profile-metric-head">
            <span className="heading-icon tone-mint"><CheckIcon size={17} /></span>
            <span>Tasks complete</span>
          </div>
          <strong>{completed}<small> / {total}</small></strong>
          <p>
            {total === 0
              ? 'No tasks yet'
              : `${completionRate}% completion rate · ${pending} open`}
          </p>
        </article>

        <article className="profile-metric card">
          <div className="profile-metric-head">
            <span className="heading-icon tone-lavender"><ChartIcon size={17} /></span>
            <span>Completion rate</span>
          </div>
          <strong>{completionRate === null ? '—' : `${completionRate}%`}</strong>
          <p>
            {total === 0
              ? 'Add a task to begin'
              : todayTasks.length === 0
                ? 'Nothing due today'
                : `${todayDone} of ${todayTasks.length} done today`}
          </p>
        </article>

        <article className="profile-metric card">
          <div className="profile-metric-head">
            <span className="heading-icon tone-sky"><TimerIcon size={17} /></span>
            <span>Focus sessions</span>
          </div>
          <strong>{sessions.length}</strong>
          <p>{sessions.length === 0 ? 'No sessions yet' : `${formatFocusDuration(totalFocus)} focused`}</p>
        </article>

        <article className="profile-metric card">
          <div className="profile-metric-head">
            <span className="heading-icon tone-peach"><FlameIcon size={17} /></span>
            <span>Best habit streak</span>
          </div>
          <strong>{bestHabit.days}<small> {bestHabit.days === 1 ? 'day' : 'days'}</small></strong>
          <p>{bestHabit.days === 0 ? 'Check in to begin' : `${bestHabit.label} · all-time best`}</p>
        </article>
      </section>

      <section className="card profile-week" aria-labelledby="profile-week-heading">
        <div className="card-heading">
          <div>
            <p className="eyebrow">This week</p>
            <h2 id="profile-week-heading">Weekly overview</h2>
          </div>
          <span className="status-pill">{weekDays[0].weekday}–{weekDays[6].weekday}</span>
        </div>

        <div className="profile-week-days" role="list" aria-label="Tasks completed each day this week">
          {weekDays.map((day) => {
            const dayTasks = tasks.filter((task) => task.dueDate === day.iso)
            const done = dayTasks.filter((task) => task.completed).length
            const volume = dayTasks.length === 0 ? 0 : Math.max(12, (dayTasks.length / weekPeak) * 100)
            const fill = dayTasks.length === 0 ? 0 : (done / dayTasks.length) * 100
            return (
              <div
                className={`profile-week-day ${day.isToday ? 'is-today' : ''} ${dayTasks.length === 0 ? 'is-empty' : ''}`}
                key={day.iso}
                role="listitem"
                aria-label={`${day.weekday} ${day.dayNumber}: ${
                  dayTasks.length === 0
                    ? 'no tasks due'
                    : `${done} of ${dayTasks.length} tasks complete`
                }`}
              >
                <span className="profile-week-label" aria-hidden="true">{day.weekday.slice(0, 2)}</span>
                <span className="profile-week-track" aria-hidden="true">
                  <span className="profile-week-volume" style={{ height: `${volume}%` }}>
                    <span className="profile-week-fill" style={{ height: `${fill}%` }} />
                  </span>
                </span>
                <span className="profile-week-count" aria-hidden="true">
                  {dayTasks.length === 0 ? '—' : `${done}/${dayTasks.length}`}
                </span>
                <span className="profile-week-date" aria-hidden="true">{day.dayNumber}</span>
              </div>
            )
          })}
        </div>

        <div className="profile-week-foot">
          <span><CheckIcon size={14} /> {weekDone} of {weekTasks.length} tasks complete</span>
          <span><TimerIcon size={14} /> {formatFocusDuration(weekFocus)} focus</span>
        </div>
      </section>

      <section className="card profile-achievements" aria-labelledby="achievements-heading">
        <div className="card-heading">
          <div>
            <p className="eyebrow">From your real check-ins</p>
            <h2 id="achievements-heading">Habit achievements</h2>
          </div>
          <span className="status-pill">{earnedAchievements}/{achievements.length} earned</span>
        </div>

        <div className="achievement-list">
          {achievements.map((achievement) => {
            const Icon = achievement.icon
            return (
              <div
                className={`achievement ${achievement.earned ? 'is-earned' : 'is-locked'}`}
                key={achievement.id}
              >
                <span className="achievement-icon" aria-hidden="true"><Icon size={16} /></span>
                <span className="achievement-copy">
                  <strong>{achievement.label}</strong>
                  <span>{achievement.detail}</span>
                </span>
                <span className="achievement-state">
                  {achievement.earned ? <CheckIcon size={12} /> : null}
                  {achievement.state}
                </span>
                {!achievement.earned ? (
                  <span className="achievement-track" aria-hidden="true">
                    <span style={{ width: `${achievement.progress}%` }} />
                  </span>
                ) : null}
              </div>
            )
          })}
        </div>
        <p className="chart-note">Only check-ins saved on this device count toward these milestones.</p>
      </section>

      <section className="card profile-links" aria-label="Profile shortcuts">
        <button type="button" className="profile-link" onClick={() => onNavigate('backup')}>
          <span className="heading-icon tone-sky"><DownloadIcon size={17} /></span>
          <span><strong>Backup &amp; restore</strong><small>Export or import your tasks and notes</small></span>
          <ChevronRightIcon size={17} />
        </button>
        <button type="button" className="profile-link" onClick={() => onNavigate('settings')}>
          <span className="heading-icon tone-lavender"><SettingsIcon size={17} /></span>
          <span><strong>Settings</strong><small>Name, appearance, time and privacy</small></span>
          <ChevronRightIcon size={17} />
        </button>
        <button type="button" className="profile-link" onClick={() => onNavigate('help')}>
          <span className="heading-icon tone-peach"><HelpIcon size={17} /></span>
          <span><strong>Help &amp; support</strong><small>Answers for installation, offline use and data</small></span>
          <ChevronRightIcon size={17} />
        </button>
      </section>

      <section className="card install-nudge">
        <div>
          <p className="eyebrow">Take it with you</p>
          <h2>A calmer home screen</h2>
          <p>Use the install button in the header to add the planner to your phone or desktop.</p>
        </div>
        <DownloadIcon size={24} />
      </section>
    </div>
  )
}
