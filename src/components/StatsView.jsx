import { PageHeader } from './PageHeader.jsx'
import {
  ChartIcon,
  CheckIcon,
  FlameIcon,
  SparkleIcon,
  SunIcon,
  TimerIcon,
} from './Icons.jsx'
import { getWeekDays } from '../lib/date.js'
import { CATEGORIES, categoryLabel } from '../lib/tasks.js'
import { HABITS, habitStreak, habitWeekCount, isHabitDone } from '../lib/habits.js'
import { focusWeekMinutes, focusSessionsToday } from '../lib/focus.js'

export function StatsView({ tasks, habits, sessions, today, now }) {
  const total = tasks.length
  const completed = tasks.filter((task) => task.completed).length
  const pending = total - completed
  const rate = total === 0 ? 0 : Math.round((completed / total) * 100)
  const todayTasks = tasks.filter((task) => task.dueDate === today)
  const todayDone = todayTasks.filter((task) => task.completed).length
  const weekDays = getWeekDays(now)
  const weekTasks = tasks.filter((task) => weekDays.some((day) => day.iso === task.dueDate))
  const weekDone = weekTasks.filter((task) => task.completed).length
  const todaySessions = focusSessionsToday(sessions, today)
  const weekMinutes = focusWeekMinutes(sessions, weekDays)
  const bestStreak = HABITS.reduce(
    (best, habit) => Math.max(best, habitStreak(habits, habit.id, today)),
    0,
  )
  const peakDay = Math.max(
    1,
    ...weekDays.map((day) => tasks.filter((task) => task.dueDate === day.iso).length),
  )
  const categories = CATEGORIES.map((category) => {
    const items = tasks.filter((task) => task.category === category.id)
    return {
      ...category,
      total: items.length,
      done: items.filter((task) => task.completed).length,
    }
  }).filter((category) => category.total > 0)

  return (
    <div className="stats-view">
      <PageHeader
        eyebrow="Progress overview"
        title="Small steps add up."
        subtitle="An honest look at the rhythm you are building — all from data on this device."
      />

      <section className="rate-banner card" aria-labelledby="rate-heading">
        <div
          className="rate-ring"
          style={{ '--rate': `${rate * 3.6}deg` }}
          role="img"
          aria-label={`${rate} percent of all tasks completed`}
        >
          <span>{rate}%</span>
        </div>
        <div className="rate-copy">
          <p className="eyebrow">All-time completion</p>
          <h2 id="rate-heading">
            {total === 0
              ? 'Your progress will grow here.'
              : completed === total
                ? 'Every task is complete. Beautiful.'
                : `${completed} of ${total} tasks complete`}
          </h2>
          <p>
            {total === 0
              ? 'Add a task to start seeing your patterns.'
              : `${pending} still open. Keep the list honest and the steps small.`}
          </p>
        </div>
      </section>

      <div className="stats-card-grid">
        <MetricCard
          tone="mint"
          icon={<CheckIcon size={18} />}
          value={completed}
          label="Tasks completed"
          hint={total > 0 ? `${rate}% of all tasks` : 'No tasks yet'}
        />
        <MetricCard
          tone="sky"
          icon={<TimerIcon size={18} />}
          value={todaySessions.length}
          label="Focus sessions today"
          hint={`${weekMinutes} minutes focused this week`}
        />
        <MetricCard
          tone="peach"
          icon={<FlameIcon size={18} />}
          value={bestStreak}
          label="Best habit streak"
          hint={bestStreak === 0 ? 'Check in to begin' : `${bestStreak} day${bestStreak === 1 ? '' : 's'} in a row`}
        />
        <MetricCard
          tone="lavender"
          icon={<SunIcon size={18} />}
          value={todayDone}
          label="Done today"
          hint={todayTasks.length === 0 ? 'Nothing due today' : `${todayTasks.length} due today`}
        />
      </div>

      <div className="stats-two-col">
        <section className="card chart-card" aria-labelledby="week-chart-heading">
          <div className="card-heading">
            <div>
              <p className="eyebrow">This week</p>
              <h2 id="week-chart-heading">Tasks by day</h2>
            </div>
            <span className="status-pill">{weekDone}/{weekTasks.length} done</span>
          </div>
          <div className="week-chart" role="img" aria-label={`${weekDone} of ${weekTasks.length} tasks due this week are complete`}>
            {weekDays.map((day) => {
              const dayTasks = tasks.filter((task) => task.dueDate === day.iso)
              const done = dayTasks.filter((task) => task.completed).length
              const height = dayTasks.length === 0 ? 4 : Math.max(12, (dayTasks.length / peakDay) * 100)
              const fill = dayTasks.length === 0 ? 0 : (done / dayTasks.length) * 100
              return (
                <div className={`week-chart-col ${day.isToday ? 'is-today' : ''}`} key={day.iso}>
                  <span className="week-chart-count">{dayTasks.length || ''}</span>
                  <div className="week-chart-track">
                    <span className="week-chart-bar" style={{ height: `${height}%` }}>
                      <span className="week-chart-fill" style={{ height: `${fill}%` }} />
                    </span>
                  </div>
                  <span className="week-chart-label">{day.weekday.slice(0, 2)}</span>
                  <span className="week-chart-date">{day.dayNumber}</span>
                </div>
              )
            })}
          </div>
          <p className="chart-note">
            {weekTasks.length === 0
              ? 'No tasks have a due date this week yet.'
              : `${weekDone} of ${weekTasks.length} tasks due ${weekDays[0].weekday} to ${weekDays[6].weekday} are complete.`}
          </p>
        </section>

        <section className="card habit-summary-card" aria-labelledby="habit-summary-heading">
          <div className="card-heading">
            <div>
              <p className="eyebrow">Consistency</p>
              <h2 id="habit-summary-heading">Habit check-ins</h2>
            </div>
            <span className="status-pill">This week</span>
          </div>
          <div className="habit-summary-list">
            {HABITS.map((habit) => {
              const done = habitWeekCount(habits, habit.id, weekDays)
              const streak = habitStreak(habits, habit.id, today)
              return (
                <div className="habit-summary-row" key={habit.id}>
                  <span className={`habit-summary-swatch tone-${habit.tone}`} aria-hidden="true" />
                  <span className="habit-summary-name">{habit.label}</span>
                  <span className="habit-summary-days" aria-label={`${done} of 7 days`}>
                    {weekDays.map((day) => (
                      <span
                        key={day.iso}
                        className={`mini-day ${isHabitDone(habits, habit.id, day.iso) ? 'is-done' : ''} ${day.isToday ? 'is-today' : ''}`}
                      />
                    ))}
                  </span>
                  <span className="habit-summary-streak">
                    {streak > 0 ? <FlameIcon size={13} /> : null}
                    {streak}d
                  </span>
                  <span className="habit-summary-count">{done}/7</span>
                </div>
              )
            })}
          </div>
          <p className="chart-note">A gentle nudge, not a scoreboard. Tap habits on Home to check in.</p>
        </section>
      </div>

      <section className="card category-card" aria-labelledby="category-heading">
        <div className="card-heading">
          <div>
            <p className="eyebrow">Where your energy goes</p>
            <h2 id="category-heading">Categories</h2>
          </div>
          <span className="status-pill"><ChartIcon size={13} /> {total} tasks</span>
        </div>
        {categories.length === 0 ? (
          <p className="chart-note">No categorized tasks yet. Add a category when creating a task.</p>
        ) : (
          <div className="category-list">
            {categories.map((category) => {
              const percent = Math.round((category.done / category.total) * 100)
              return (
                <div className="category-row" key={category.id}>
                  <span className="category-row-name">{categoryLabel(category.id)}</span>
                  <span className="category-row-track">
                    <span style={{ width: `${percent}%` }} />
                  </span>
                  <span className="category-row-value">{category.done}/{category.total}</span>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <div className="stats-quote">
        <SparkleIcon size={16} />
        <p>Progress is quieter than perfection. Keep showing up.</p>
      </div>
    </div>
  )
}

function MetricCard({ tone, icon, value, label, hint }) {
  return (
    <article className="metric-card card">
      <span className={`metric-icon tone-${tone}`}>{icon}</span>
      <strong className="metric-value">{value}</strong>
      <span className="metric-label">{label}</span>
      <span className="metric-hint">{hint}</span>
    </article>
  )
}
