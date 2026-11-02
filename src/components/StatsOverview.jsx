import { CheckIcon, ListIcon, SunIcon, FlagIcon } from './Icons.jsx'

export function StatsOverview({ total, completed, remaining, todayCount }) {
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100)

  return (
    <section className="stats-section" aria-label="Task summary">
      <div className="stats-grid">
        <StatCard icon={<ListIcon />} label="Total tasks" value={total} tone="neutral" />
        <StatCard icon={<CheckIcon />} label="Completed" value={completed} tone="green" />
        <StatCard icon={<FlagIcon />} label="Remaining" value={remaining} tone="amber" />
        <StatCard icon={<SunIcon />} label="Due today" value={todayCount} tone="blue" />
      </div>

      <div className="progress-card">
        <div className="progress-head">
          <div>
            <h2>Progress overview</h2>
            <p className="progress-caption">
              {total === 0
                ? 'Add your first task to start tracking progress.'
                : completed === total
                  ? 'Everything is done. Enjoy the rest of your day!'
                  : `${completed} of ${total} tasks completed`}
            </p>
          </div>
          <span className="progress-percent">{percent}%</span>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label="Task completion progress"
        >
          <div className="progress-fill" style={{ width: `${percent}%` }} />
        </div>
      </div>
    </section>
  )
}

function StatCard({ icon, label, value, tone }) {
  return (
    <div className={`stat-card stat-${tone}`}>
      <span className="stat-icon">{icon}</span>
      <div>
        <p className="stat-value">{value}</p>
        <p className="stat-label">{label}</p>
      </div>
    </div>
  )
}
