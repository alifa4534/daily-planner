import {
  BookIcon,
  CheckIcon,
  ExerciseIcon,
  FlameIcon,
  MeditationIcon,
  WaterIcon,
} from './Icons.jsx'
import { HABITS, completedHabitsToday, habitStreak, habitWeekCount, isHabitDone } from '../lib/habits.js'
import { getWeekDays } from '../lib/date.js'

const HABIT_ICONS = {
  reading: BookIcon,
  exercise: ExerciseIcon,
  water: WaterIcon,
  meditation: MeditationIcon,
}

export function HabitStreakCard({ habits, today, now, onToggle }) {
  const weekDays = getWeekDays(now)
  const doneToday = completedHabitsToday(habits, today)

  return (
    <section className="habits-card card" aria-labelledby="habits-heading">
      <div className="card-heading">
        <div className="heading-with-icon">
          <span className="heading-icon tone-peach" aria-hidden="true">
            <FlameIcon size={19} />
          </span>
          <div>
            <h2 id="habits-heading">Habit streaks</h2>
            <p>{doneToday} of {HABITS.length} checked in today</p>
          </div>
        </div>
        <span className="streak-summary">
          <FlameIcon size={14} />
          {HABITS.reduce((best, habit) => Math.max(best, habitStreak(habits, habit.id, today)), 0)}
          <span className="sr-only">day best current streak</span>
        </span>
      </div>

      <div className="habit-grid">
        {HABITS.map((habit) => {
          const Icon = HABIT_ICONS[habit.id]
          const done = isHabitDone(habits, habit.id, today)
          const streak = habitStreak(habits, habit.id, today)
          const weekCount = habitWeekCount(habits, habit.id, weekDays)
          return (
            <button
              key={habit.id}
              type="button"
              className={`habit-tile tone-${habit.tone} ${done ? 'is-done' : ''}`}
              role="checkbox"
              aria-checked={done}
              aria-label={`${done ? 'Mark' : 'Complete'} ${habit.label} for today`}
              onClick={() => onToggle(habit.id)}
            >
              <span className="habit-top">
                <span className="habit-icon">
                  <Icon size={19} />
                </span>
                <span className="habit-check" aria-hidden="true">
                  {done ? <CheckIcon size={12} /> : null}
                </span>
              </span>
              <span className="habit-name">{habit.label}</span>
              <span className="habit-days">{weekCount}/7 this week</span>
              <span className="habit-streak">
                <FlameIcon size={12} />
                {streak === 0 ? 'Start a streak' : `${streak} day${streak === 1 ? '' : 's'}`}
              </span>
              <span className="habit-dots" aria-hidden="true">
                {weekDays.map((day) => (
                  <span
                    key={day.iso}
                    className={`habit-dot ${isHabitDone(habits, habit.id, day.iso) ? 'is-filled' : ''} ${day.isToday ? 'is-today' : ''}`}
                    title={`${day.weekday} ${day.dayNumber}`}
                  />
                ))}
              </span>
            </button>
          )
        })}
      </div>

      <p className="habit-hint">Tap a habit to check in for today.</p>
    </section>
  )
}
