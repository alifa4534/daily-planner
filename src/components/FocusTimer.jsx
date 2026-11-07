import {
  CheckIcon,
  PauseIcon,
  PlayIcon,
  ResetIcon,
  SparkleIcon,
  TimerIcon,
} from './Icons.jsx'

const CIRCUMFERENCE = 2 * Math.PI * 86

export function FocusTimer({ focus, variant = 'card' }) {
  const stateLabel = {
    idle: 'Ready when you are',
    running: 'Focusing now',
    paused: 'Paused',
    complete: 'Session complete',
  }[focus.mode]
  const actionLabel =
    focus.mode === 'running'
      ? 'Pause'
      : focus.mode === 'paused'
        ? 'Resume'
        : focus.mode === 'complete'
          ? 'Start again'
          : 'Start'

  return (
    <section className={`focus-card focus-${variant}`} aria-labelledby={`focus-heading-${variant}`}>
      <div className="focus-head">
        <div className="heading-with-icon focus-heading">
          <span className="focus-icon" aria-hidden="true">
            <TimerIcon size={19} />
          </span>
          <div>
            <h2 id={`focus-heading-${variant}`}>Focus timer</h2>
            <p>A quiet 25-minute stretch</p>
          </div>
        </div>
        <span className="focus-session-count">
          {focus.sessionsToday} today
        </span>
      </div>

      <div className={`timer-ring-wrap ${variant === 'full' ? 'timer-ring-large' : ''}`}>
        <svg className="timer-ring" viewBox="0 0 200 200" aria-hidden="true">
          <circle className="timer-track" cx="100" cy="100" r="86" />
          <circle
            className="timer-progress"
            cx="100"
            cy="100"
            r="86"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - focus.progress)}
          />
        </svg>
        <div className="timer-center">
          {focus.isComplete ? (
            <span className="timer-complete-icon" aria-hidden="true">
              <CheckIcon size={22} />
            </span>
          ) : null}
          <span className="timer-clock" role="timer" aria-label={`${focus.clock} remaining`}>
            {focus.clock}
          </span>
          <span className="timer-state">{stateLabel}</span>
        </div>
      </div>

      <div className="focus-controls">
        <button
          type="button"
          className="focus-primary"
          onClick={focus.isRunning ? focus.pause : focus.start}
        >
          {focus.isRunning ? <PauseIcon size={17} /> : <PlayIcon size={17} />}
          {actionLabel}
        </button>
        <button
          type="button"
          className="focus-reset"
          onClick={focus.reset}
          aria-label="Reset timer"
          title="Reset timer"
        >
          <ResetIcon size={18} />
        </button>
        <span className="focus-minutes">
          <SparkleIcon size={14} />
          {focus.minutesToday} min today
        </span>
      </div>

      {variant === 'full' ? (
        <p className="focus-footnote">
          The timer keeps its place when you switch tabs, and checks the real clock when you return.
          Your sessions are saved in this browser.
        </p>
      ) : null}
    </section>
  )
}
