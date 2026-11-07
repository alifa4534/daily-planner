import { useEffect, useMemo, useState } from 'react'
import { PageHeader } from './PageHeader.jsx'
import { TaskCard } from './TaskCard.jsx'
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon,
} from './Icons.jsx'
import {
  formatLongDate,
  getWeekdayLabels,
  parseISODate,
  toISODate,
} from '../lib/date.js'
import { loadPreferences } from '../lib/preferences.js'

function monthStart(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function monthCells(date, weekStartsOn) {
  const first = monthStart(date)
  const offset = (first.getDay() - weekStartsOn + 7) % 7
  const start = new Date(first)
  start.setDate(first.getDate() - offset)
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start)
    day.setDate(start.getDate() + index)
    return day
  })
}

export function CalendarView({ tasks, today, onAdd, onToggle, onEdit, onDelete }) {
  const [month, setMonth] = useState(() => monthStart(new Date()))
  const [selected, setSelected] = useState(today)
  const weekStartsOn = loadPreferences().weekStartsOn
  const cells = useMemo(() => monthCells(month, weekStartsOn), [month, weekStartsOn])
  const weekdayLabels = getWeekdayLabels(weekStartsOn)
  const selectedDate = parseISODate(selected)
  const selectedTasks = tasks.filter((task) => task.dueDate === selected)
  const todayDate = parseISODate(today)

  useEffect(() => {
    // If the month changes, move the selection into the visible month.
    if (selectedDate && selectedDate.getMonth() === month.getMonth() && selectedDate.getFullYear() === month.getFullYear()) {
      return
    }
    const fallback =
      todayDate && todayDate.getMonth() === month.getMonth() && todayDate.getFullYear() === month.getFullYear()
        ? todayDate
        : month
    setSelected(toISODate(fallback))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month])

  function moveMonth(offset) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1))
  }

  const monthTitle = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(month)

  return (
    <div className="calendar-view">
      <PageHeader
        eyebrow="Plan ahead"
        title="Calendar"
        subtitle="See your tasks in the shape of the month, then make a little room."
        action={
          <button type="button" className="btn btn-primary" onClick={() => onAdd(selected)}>
            <PlusIcon size={17} />
            Add task
          </button>
        }
      />

      <div className="calendar-layout">
        <section className="calendar-card card" aria-label={monthTitle}>
          <div className="calendar-head">
            <button type="button" className="round-button" onClick={() => moveMonth(-1)} aria-label="Previous month">
              <ChevronLeftIcon size={19} />
            </button>
            <div>
              <p className="eyebrow">Your month</p>
              <h2>{monthTitle}</h2>
            </div>
            <button type="button" className="round-button" onClick={() => moveMonth(1)} aria-label="Next month">
              <ChevronRightIcon size={19} />
            </button>
          </div>

          <div className="calendar-weekdays" aria-hidden="true">
            {weekdayLabels.map((label) => (
              <span key={label}>{label.slice(0, 1)}</span>
            ))}
          </div>

          <div className="calendar-grid">
            {cells.map((day) => {
              const iso = toISODate(day)
              const dayTasks = tasks.filter((task) => task.dueDate === iso)
              const done = dayTasks.filter((task) => task.completed).length
              const inMonth = day.getMonth() === month.getMonth()
              const isToday = iso === today
              const isSelected = iso === selected
              return (
                <button
                  type="button"
                  key={iso}
                  className={`calendar-day ${inMonth ? '' : 'is-outside'} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => setSelected(iso)}
                  aria-label={`${formatLongDate(day)}${dayTasks.length ? `, ${dayTasks.length} tasks, ${done} complete` : ', no tasks'}`}
                  aria-pressed={isSelected}
                >
                  <span className="calendar-day-number">{day.getDate()}</span>
                  {dayTasks.length > 0 ? (
                    <span className="calendar-day-dots" aria-hidden="true">
                      {dayTasks.slice(0, 3).map((task, index) => (
                        <span
                          key={task.id}
                          className={`calendar-dot ${task.completed ? 'is-done' : ''} ${index === 0 ? 'is-lead' : ''}`}
                        />
                      ))}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>

          <div className="calendar-legend">
            <span><i className="calendar-dot is-lead" aria-hidden="true" /> Has tasks</span>
            <span><i className="calendar-dot is-done" aria-hidden="true" /> All complete</span>
            <button type="button" className="text-link" onClick={() => setSelected(today)}>
              Jump to today
            </button>
          </div>
        </section>

        <section className="calendar-day-panel card" aria-labelledby="calendar-day-heading">
          <div className="card-heading">
            <div className="heading-with-icon">
              <span className="heading-icon tone-sky" aria-hidden="true">
                <CalendarIcon size={18} />
              </span>
              <div>
                <h2 id="calendar-day-heading">
                  {selectedDate ? formatLongDate(selectedDate) : 'Selected day'}
                </h2>
                <p>
                  {selectedTasks.length === 0
                    ? 'Nothing scheduled'
                    : `${selectedTasks.filter((task) => task.completed).length} of ${selectedTasks.length} complete`}
                </p>
              </div>
            </div>
          </div>

          {selectedTasks.length === 0 ? (
            <div className="calendar-empty">
              <p>A clear page for this day.</p>
              <button type="button" className="btn btn-soft" onClick={() => onAdd(selected)}>
                <PlusIcon size={16} />
                Add task for this day
              </button>
            </div>
          ) : (
            <div className="task-list calendar-task-list">
              {selectedTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onToggle={onToggle}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
