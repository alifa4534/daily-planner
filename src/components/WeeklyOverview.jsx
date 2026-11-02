import { getWeekDays } from '../lib/date.js'

export function WeeklyOverview({ tasks }) {
  const days = getWeekDays()
  const weekIsos = new Set(days.map((day) => day.iso))
  const weekTasks = tasks.filter((task) => weekIsos.has(task.dueDate))
  const weekDone = weekTasks.filter((task) => task.completed).length

  return (
    <section className="panel weekly-panel" aria-label="Weekly overview">
      <div className="panel-head">
        <h2>This week</h2>
        <span className="panel-hint">
          {weekTasks.length === 0 ? 'No tasks' : `${weekDone}/${weekTasks.length} done`}
        </span>
      </div>

      <div className="week-grid">
        {days.map((day) => {
          const dayTasks = tasks.filter((task) => task.dueDate === day.iso)
          const dayDone = dayTasks.filter((task) => task.completed).length
          const allDone = dayTasks.length > 0 && dayDone === dayTasks.length
          return (
            <div
              key={day.iso}
              className={`week-day ${day.isToday ? 'is-today' : ''}`}
              title={
                dayTasks.length === 0
                  ? `${day.weekday}: no tasks`
                  : `${day.weekday}: ${dayDone} of ${dayTasks.length} done`
              }
            >
              <span className="week-label">{day.weekday.slice(0, 2)}</span>
              <span className="week-date">{day.dayNumber}</span>
              <span
                className={`week-dot ${dayTasks.length === 0 ? 'is-empty' : ''} ${
                  allDone ? 'is-done' : ''
                }`}
                aria-hidden="true"
              >
                {dayTasks.length > 0 ? (allDone ? '✓' : dayTasks.length) : ''}
              </span>
            </div>
          )
        })}
      </div>
      <p className="week-footnote">Tasks due Sunday to Saturday of this week.</p>
    </section>
  )
}
