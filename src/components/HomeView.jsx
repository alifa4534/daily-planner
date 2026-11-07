import { TodayTasksCard } from './TodayTasksCard.jsx'
import { HabitStreakCard } from './HabitStreakCard.jsx'
import { FocusTimer } from './FocusTimer.jsx'

export function HomeView({
  tasks,
  today,
  now,
  habits,
  focus,
  onToggleTask,
  onEditTask,
  onAddTask,
  onViewTasks,
  onToggleHabit,
}) {
  return (
    <div className="home-view">
      <div className="home-lead">
        <div>
          <p className="eyebrow">Your day</p>
          <h1>Make today feel lighter.</h1>
          <p className="page-subtitle">
            A few good things, a little focus, and room to breathe.
          </p>
        </div>
        <span className="home-leaf" aria-hidden="true">
          <svg viewBox="0 0 120 96" width="120" height="96" fill="none">
            <path d="M22 78c25-7 48-27 58-53 10 24 8 54-17 65-15 7-31 1-41-12Z" fill="var(--leaf-fill)" />
            <path d="M33 73c15-17 30-29 48-40" stroke="var(--leaf-line)" strokeWidth="2" strokeLinecap="round" />
            <path d="M55 60c-5-9-4-18 1-26M64 51c8-2 15 1 20 8" stroke="var(--leaf-line)" strokeWidth="2" strokeLinecap="round" />
            <circle cx="91" cy="18" r="5" fill="var(--sun-soft)" />
          </svg>
        </span>
      </div>

      <div className="home-grid">
        <div className="home-main">
          <TodayTasksCard
            tasks={tasks}
            today={today}
            onToggle={onToggleTask}
            onEdit={onEditTask}
            onAdd={onAddTask}
            onViewAll={onViewTasks}
          />
          <FocusTimer focus={focus} />
        </div>
        <div className="home-side">
          <HabitStreakCard
            habits={habits}
            today={today}
            now={now}
            onToggle={onToggleHabit}
          />
        </div>
      </div>
    </div>
  )
}
