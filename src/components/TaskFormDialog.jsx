import { useEffect, useRef, useState } from 'react'
import { Modal } from './Modal.jsx'
import { CATEGORIES, PRIORITIES } from '../lib/tasks.js'
import { todayISO } from '../lib/date.js'

const PRIORITY_LABELS = { high: 'High', medium: 'Medium', low: 'Low' }

function getInitialForm(task, defaultDate) {
  return {
    title: task?.title ?? '',
    description: task?.description ?? '',
    dueDate: task?.dueDate ?? defaultDate ?? todayISO(),
    dueTime: task?.dueTime ?? '',
    priority: task?.priority ?? 'medium',
    category: task?.category ?? '',
  }
}

export function TaskFormDialog({ task, defaultDate, onSave, onClose }) {
  const [form, setForm] = useState(() => getInitialForm(task, defaultDate))
  const [error, setError] = useState('')
  const titleRef = useRef(null)
  const isEditing = Boolean(task)

  useEffect(() => {
    titleRef.current?.focus()
    titleRef.current?.select()
  }, [])

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    if (error) setError('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    const title = form.title.trim()
    if (!title) {
      setError('Please give your task a title.')
      titleRef.current?.focus()
      return
    }
    if (!form.dueDate) {
      setError('Please choose a due date.')
      return
    }
    onSave({
      title,
      description: form.description.trim(),
      dueDate: form.dueDate,
      dueTime: form.dueTime,
      priority: form.priority,
      category: form.category,
    })
  }

  return (
    <Modal
      title={isEditing ? 'Edit task' : 'Add a task'}
      subtitle={isEditing ? 'Update the details and save.' : 'What would you like to get done?'}
      onClose={onClose}
      labelledBy="task-form-title"
    >
      <form className="task-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="task-title">
            Task title <span className="required">*</span>
          </label>
          <input
            id="task-title"
            ref={titleRef}
            type="text"
            value={form.title}
            maxLength={120}
            placeholder="e.g. Submit the assignment"
            onChange={(event) => update('title', event.target.value)}
            aria-invalid={Boolean(error) && !form.title.trim()}
            aria-describedby={error ? 'task-form-error' : undefined}
          />
        </div>

        <div className="field">
          <label htmlFor="task-description">
            Description <span className="optional">(optional)</span>
          </label>
          <textarea
            id="task-description"
            rows={3}
            value={form.description}
            maxLength={500}
            placeholder="Add a short note about this task…"
            onChange={(event) => update('description', event.target.value)}
          />
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="task-date">Due date</label>
            <input
              id="task-date"
              type="date"
              value={form.dueDate}
              onChange={(event) => update('dueDate', event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="task-time">
              Time <span className="optional">(optional)</span>
            </label>
            <input
              id="task-time"
              type="time"
              value={form.dueTime}
              onChange={(event) => update('dueTime', event.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="task-category">
            Category <span className="optional">(optional)</span>
          </label>
          <select
            id="task-category"
            value={form.category}
            onChange={(event) => update('category', event.target.value)}
          >
            <option value="">No category</option>
            {CATEGORIES.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
        </div>

        <fieldset className="field priority-field">
          <legend>Priority</legend>
          <div className="priority-options" role="radiogroup" aria-label="Priority">
            {PRIORITIES.map((priority) => (
              <label
                key={priority}
                className={`priority-option priority-${priority} ${
                  form.priority === priority ? 'is-selected' : ''
                }`}
              >
                <input
                  type="radio"
                  name="task-priority"
                  value={priority}
                  checked={form.priority === priority}
                  onChange={() => update('priority', priority)}
                />
                <span className="priority-dot" aria-hidden="true" />
                {PRIORITY_LABELS[priority]}
              </label>
            ))}
          </div>
        </fieldset>

        {error ? (
          <p className="form-error" id="task-form-error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {isEditing ? 'Save changes' : 'Add task'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
