import { PageHeader } from './PageHeader.jsx'
import { FocusTimer } from './FocusTimer.jsx'
import { CheckIcon, MoonIcon, TimerIcon } from './Icons.jsx'

export function TimerView({ focus }) {
  return (
    <div className="timer-view">
      <PageHeader
        eyebrow="Deep work"
        title="Focus timer"
        subtitle="One thing at a time. Twenty-five minutes is enough to begin."
      />
      <FocusTimer focus={focus} variant="full" />

      <div className="timer-info-grid">
        <article className="card timer-info-card">
          <span className="heading-icon tone-mint"><CheckIcon size={18} /></span>
          <h2>Today</h2>
          <p className="timer-info-big">{focus.sessionsToday}</p>
          <p className="timer-info-label">
            session{focus.sessionsToday === 1 ? '' : 's'} completed · {focus.minutesToday} minutes
          </p>
        </article>
        <article className="card timer-info-card">
          <span className="heading-icon tone-lavender"><TimerIcon size={18} /></span>
          <h2>How it works</h2>
          <p>
            Start a 25-minute session, then pause or reset whenever you need. The timer is based on
            the real clock, so switching tabs or turning off the screen does not steal time.
          </p>
        </article>
        <article className="card timer-info-card">
          <span className="heading-icon tone-sky"><MoonIcon size={18} /></span>
          <h2>Make it gentle</h2>
          <p>
            Put your phone face down, choose one task, and let the rest wait. A short session still
            counts as showing up.
          </p>
        </article>
      </div>
    </div>
  )
}
