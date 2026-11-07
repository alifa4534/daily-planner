import { TaskCard } from './TaskCard.jsx'
import {
  PlusIcon,
  CheckIcon,
  ListIcon,
  FlagIcon,
  SunIcon,
  SearchIcon,
  CloseIcon,
} from './Icons.jsx'
import { CATEGORIES } from '../lib/tasks.js'

const FILTERS = [
  { id: 'all', label: 'All', icon: <ListIcon size={15} /> },
  { id: 'today', label: 'Today', icon: <SunIcon size={15} /> },
  { id: 'pending', label: 'Pending', icon: <FlagIcon size={15} /> },
  { id: 'completed', label: 'Completed', icon: <CheckIcon size={15} /> },
]

const EMPTY_COPY = {
  all: {
    title: 'Your day is a blank page',
    body: 'Add your first task and take one small step. Everything is saved privately in this browser.',
  },
  today: {
    title: 'Nothing due today',
    body: 'A clear day. Add a task for today or check what is coming up under All.',
  },
  pending: {
    title: 'No pending tasks',
    body: 'You are all caught up. Every task on your list has been completed.',
  },
  completed: {
    title: 'No completed tasks yet',
    body: 'Tick off a task when it is done and it will appear here.',
  },
}

export function TasksPanel({
  tasks,
  counts,
  filter,
  onFilterChange,
  sort,
  onSortChange,
  search,
  onSearchChange,
  category,
  onCategoryChange,
  onClearFilters,
  totalTasks,
  onAdd,
  onToggle,
  onEdit,
  onDelete,
  onClearAll,
}) {
  const narrowed = search.trim() !== '' || category !== 'all'
  const empty = narrowed
    ? {
        title: 'No matching tasks',
        body: 'Try a different search word or choose another category. Your other tasks are still here.',
      }
    : (EMPTY_COPY[filter] ?? EMPTY_COPY.all)

  return (
    <section className="tasks-panel" aria-labelledby="tasks-heading">
      <div className="tasks-head">
        <div>
          <h2 id="tasks-heading">Your task list</h2>
          <p className="section-subtitle">
            {totalTasks === 0
              ? 'No tasks yet'
              : narrowed
                ? `${tasks.length} of ${totalTasks} task${totalTasks === 1 ? '' : 's'} shown`
                : `${totalTasks} task${totalTasks === 1 ? '' : 's'} in your planner`}
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-add" onClick={onAdd}>
          <PlusIcon size={17} />
          Add task
        </button>
      </div>

      <div className="tasks-toolbar">
        <div className="search-field" role="search">
          <label className="sr-only" htmlFor="task-search">
            Search tasks
          </label>
          <SearchIcon size={16} />
          <input
            id="task-search"
            type="text"
            value={search}
            placeholder="Search title or description"
            autoComplete="off"
            onChange={(event) => onSearchChange(event.target.value)}
          />
          {search ? (
            <button
              type="button"
              className="search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              title="Clear search"
            >
              <CloseIcon size={14} />
            </button>
          ) : null}
        </div>

        <div className="filter-tabs" role="tablist" aria-label="Filter tasks">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              className={`filter-tab ${filter === item.id ? 'is-active' : ''}`}
              onClick={() => onFilterChange(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
              <span className="filter-count">{counts[item.id] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="toolbar-controls">
          <div className="select-control">
            <label htmlFor="category-filter">Category</label>
            <select
              id="category-filter"
              value={category}
              onChange={(event) => onCategoryChange(event.target.value)}
            >
              <option value="all">All categories</option>
              {CATEGORIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
              <option value="uncategorized">No category</option>
            </select>
          </div>

          <div className="select-control">
            <label htmlFor="sort-select">Sort by</label>
            <select
              id="sort-select"
              value={sort}
              onChange={(event) => onSortChange(event.target.value)}
            >
              <option value="priority">Priority</option>
              <option value="date">Due date</option>
              <option value="newest">Newest added</option>
            </select>
          </div>
        </div>
      </div>

      {tasks.length === 0 ? (
        <EmptyState
          title={empty.title}
          body={empty.body}
          onAdd={onAdd}
          onShowAll={() => onFilterChange('all')}
          onClearFilters={narrowed ? onClearFilters : undefined}
          hasTasks={totalTasks > 0}
          filter={filter}
        />
      ) : (
        <div className="task-list">
          {tasks.map((task) => (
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

      {totalTasks > 0 ? (
        <div className="tasks-footer">
          <span>
            {counts.completed} of {counts.all} tasks completed
          </span>
          <button type="button" className="link-button link-danger" onClick={onClearAll}>
            Clear all tasks
          </button>
        </div>
      ) : null}
    </section>
  )
}

function EmptyState({ filter, title, body, onAdd, onShowAll, onClearFilters, hasTasks }) {
  return (
    <div className="empty-state">
      <div className="empty-art" aria-hidden="true">
        <svg viewBox="0 0 120 100" width="120" height="100">
          <ellipse className="empty-shadow" cx="60" cy="90" rx="38" ry="5" />
          <rect
            className="empty-card"
            x="26"
            y="14"
            width="68"
            height="68"
            rx="12"
            strokeWidth="2"
          />
          <rect className="empty-head" x="26" y="14" width="68" height="16" rx="8" />
          <circle className="empty-check" cx="42" cy="46" r="5" strokeWidth="2.5" />
          <path
            className="empty-check-ink"
            d="m39.6 46 1.8 1.8 3.4-3.6"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path className="empty-line" d="M54 44h26M54 50h16" strokeWidth="3" strokeLinecap="round" />
          <circle className="empty-check" cx="42" cy="64" r="5" strokeWidth="2.5" />
          <path className="empty-line-soft" d="M54 62h24M54 68h13" strokeWidth="3" strokeLinecap="round" />
          <circle className="empty-sun" cx="96" cy="24" r="4" />
          <circle className="empty-dot" cx="18" cy="52" r="3" />
        </svg>
      </div>
      <h3>{title}</h3>
      <p>{body}</p>
      <div className="empty-actions">
        <button type="button" className="btn btn-primary" onClick={onAdd}>
          <PlusIcon size={17} />
          Add a task
        </button>
        {onClearFilters ? (
          <button type="button" className="btn btn-ghost" onClick={onClearFilters}>
            Clear search and filters
          </button>
        ) : hasTasks && filter !== 'all' ? (
          <button type="button" className="btn btn-ghost" onClick={onShowAll}>
            View all tasks
          </button>
        ) : null}
      </div>
    </div>
  )
}
