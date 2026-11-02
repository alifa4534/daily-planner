import { CheckIcon, ClockIcon, PencilIcon, TagIcon, TrashIcon } from './Icons.jsx'
import { formatRelativeDueDate, formatTime, isOverdue } from '../lib/date.js'
import { categoryLabel } from '../lib/tasks.js'

const PRIORITY_LABELS = { high: 'High', medium: 'Medium', low: 'Low' }

export function TaskCard({ task, onToggle, onEdit, onDelete }) {
  const overdue = isOverdue(task)
  const dueLabel = task.dueDate ? formatRelativeDueDate(task.dueDate) : ''

  return (
    <article
      className={`task-card ${task.completed ? 'is-completed' : ''} ${
        overdue ? 'is-overdue' : ''
      }`}
    >
      <button
        type="button"
        className="check-button"
        role="checkbox"
        aria-checked={task.completed}
        aria-label={task.completed ? `Mark "${task.title}" as incomplete` : `Complete "${task.title}"`}
        onClick={() => onToggle(task.id)}
      >
        <CheckIcon size={15} />
      </button>

      <div className="task-body">
        <div className="task-top">
          <h3 className="task-title">{task.title}</h3>
          <span className={`priority-badge priority-${task.priority}`}>
            {PRIORITY_LABELS[task.priority]}
          </span>
        </div>

        {task.description ? <p className="task-description">{task.description}</p> : null}

        <div className="task-meta">
          {task.category ? (
            <span className="meta-chip category-chip">
              <TagIcon size={12} />
              {categoryLabel(task.category)}
            </span>
          ) : null}
          {dueLabel ? (
            <span className={`meta-chip ${overdue ? 'meta-overdue' : ''}`}>
              <ClockIcon size={14} />
              {dueLabel}
              {task.dueTime ? ` · ${formatTime(task.dueTime)}` : ''}
            </span>
          ) : (
            <span className="meta-chip meta-muted">No due date</span>
          )}
          {overdue ? <span className="overdue-tag">Overdue</span> : null}
        </div>
      </div>

      <div className="task-actions">
        <button
          type="button"
          className="icon-button"
          onClick={() => onEdit(task)}
          aria-label={`Edit "${task.title}"`}
          title="Edit task"
        >
          <PencilIcon size={16} />
        </button>
        <button
          type="button"
          className="icon-button icon-button-danger"
          onClick={() => onDelete(task)}
          aria-label={`Delete "${task.title}"`}
          title="Delete task"
        >
          <TrashIcon size={16} />
        </button>
      </div>
    </article>
  )
}
