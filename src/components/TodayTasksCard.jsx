import { CheckIcon, ClockIcon, PlusIcon, ArrowRightIcon, SunIcon } from './Icons.jsx'
import { categoryLabel } from '../lib/tasks.js'
import { formatTime } from '../lib/date.js'

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 }

export function TodayTasksCard({ tasks, today, onToggle, onEdit, onAdd, onViewAll }) {
  const todayTasks = tasks
    .filter((task) => task.dueDate === today)
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1
      return (
        (PRIORITY_RANK[a.priority] ?? 1) - (PRIORITY_RANK[b.priority] ?? 1) ||
        (a.dueTime || '99:99').localeCompare(b.dueTime || '99:99')
      )
    })
  const completed = todayTasks.filter((task) => task.completed).length
  const percent = todayTasks.length === 0 ? 0 : Math.round((completed / todayTasks.length) * 100)
  const visible = todayTasks.slice(0, 4)

  return (
    <section className="today-card card" aria-labelledby="today-tasks-heading">
      <div className="card-heading">
        <div className="heading-with-icon">
          <span className="heading-icon tone-mint" aria-hidden="true">
            <SunIcon size={19} />
          </span>
          <div>
            <h2 id="today-tasks-heading">Today&rsquo;s tasks</h2>
            <p>
              {todayTasks.length === 0
                ? 'A fresh page for today'
                : `${completed} of ${todayTasks.length} completed`}
            </p>
          </div>
        </div>
        <button type="button" className="add-compact" onClick={onAdd} aria-label="Add task">
          <PlusIcon size={19} />
        </button>
      </div>

      <div className="today-progress">
        <div
          className="progress-track today-progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label="Today's task completion"
        >
          <span className="progress-fill" style={{ width: `${percent}%` }} />
        </div>
        <span>{percent}%</span>
      </div>

      {todayTasks.length === 0 ? (
        <div className="today-empty">
          <span className="today-empty-art" aria-hidden="true">
            <SunIcon size={25} />
          </span>
          <h3>Your day is a blank page</h3>
          <p>Add one small thing for today and begin there. Everything stays private on this device.</p>
        </div>
      ) : (
        <div className="today-list">
          {visible.map((task) => (
            <article
              key={task.id}
              className={`today-task ${task.completed ? 'is-completed' : ''}`}
            >
              <button
                type="button"
                className="check-button today-check"
                role="checkbox"
                aria-checked={task.completed}
                aria-label={
                  task.completed
                    ? `Mark "${task.title}" as incomplete`
                    : `Complete "${task.title}"`
                }
                onClick={() => onToggle(task.id)}
              >
                <CheckIcon size={14} />
              </button>
              <div className="today-task-copy">
                <p className="today-task-title">{task.title}</p>
                <div className="today-task-meta">
                  {task.dueTime ? (
                    <span>
                      <ClockIcon size={12} />
                      {formatTime(task.dueTime)}
                    </span>
                  ) : null}
                  {task.category ? <span>{categoryLabel(task.category)}</span> : null}
                  <span className={`priority-text priority-text-${task.priority}`}>
                    {task.priority}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="task-open"
                onClick={() => onEdit(task)}
                aria-label={`Edit "${task.title}"`}
              >
                <ArrowRightIcon size={16} />
              </button>
            </article>
          ))}
        </div>
      )}

      <div className="card-footer-row">
        <span>
          {todayTasks.length > visible.length
            ? `${todayTasks.length - visible.length} more due today`
            : todayTasks.length > 0
              ? 'You are making space for what matters.'
              : 'Start with something gentle.'}
        </span>
        <button type="button" className="text-link" onClick={onViewAll}>
          View all tasks
          <ArrowRightIcon size={14} />
        </button>
      </div>
    </section>
  )
}
