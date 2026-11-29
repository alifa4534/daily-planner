import {
  ArrowRightIcon,
  CalendarIcon,
  ChartIcon,
  CheckIcon,
  DownloadIcon,
  FlameIcon,
  HomeIcon,
  ListIcon,
  NoteIcon,
  SettingsIcon,
  SunIcon,
  TimerIcon,
} from './Icons.jsx'
import dashboardShot from '../assets/landing/dashboard.jpg'
import calendarShot from '../assets/landing/calendar.jpg'
import focusShot from '../assets/landing/focus-timer.jpg'
import statsShot from '../assets/landing/stats.jpg'
import backupShot from '../assets/landing/backup.jpg'

const DEMO_HREF = '#home'

const FEATURES = [
  {
    id: 'dashboard',
    icon: HomeIcon,
    tone: 'mint',
    title: 'A dashboard for today',
    body: 'Your greeting, the date, today’s tasks and all four habit check-ins on one calm screen — with the progress you have already made.',
  },
  {
    id: 'tasks',
    icon: ListIcon,
    tone: 'sky',
    title: 'Tasks that stay tidy',
    body: 'Give every task a due date and time, a priority and a category. Then search, filter and sort the list until today feels doable.',
  },
  {
    id: 'habits',
    icon: FlameIcon,
    tone: 'peach',
    title: 'Habits and streaks',
    body: 'Reading, exercise, water and meditation, each with a gentle daily check-in and a streak that keeps count for you.',
  },
  {
    id: 'timer',
    icon: TimerIcon,
    tone: 'lavender',
    title: '25-minute focus timer',
    body: 'One focused session at a time. The countdown keeps its place when you switch tabs or reload, and every finished session is logged.',
  },
  {
    id: 'calendar',
    icon: CalendarIcon,
    tone: 'mint',
    title: 'A month you can read',
    body: 'Open the calendar, see which days already have work on them, and add, edit or complete tasks without leaving the month view.',
  },
  {
    id: 'stats',
    icon: ChartIcon,
    tone: 'sky',
    title: 'Progress overview',
    body: 'Completion rate, tasks by day, habit check-ins and how your categories balance — all measured from the data on this device.',
  },
]

const EXTRAS = [
  { icon: NoteIcon, label: 'A quick notes page for the thoughts that do not need a task' },
  { icon: DownloadIcon, label: 'JSON backup and restore, including older backup files' },
  { icon: SunIcon, label: 'Light and dark themes, remembered between visits' },
  { icon: SettingsIcon, label: '12 or 24-hour clock and your preferred week start' },
  { icon: CheckIcon, label: 'Installable as an app, with an offline app shell' },
  { icon: ListIcon, label: 'Keyboard-friendly dialogs and a built-in help page' },
]

const GALLERY = [
  {
    id: 'dashboard',
    src: dashboardShot,
    alt: 'The My Daily Planner dashboard showing today’s tasks, four habit check-ins with streaks and the next focus session.',
    title: 'Dashboard',
    body: 'Today’s tasks, habit streaks and your next focus session in one place.',
    wide: true,
  },
  {
    id: 'calendar',
    src: calendarShot,
    alt: 'The month calendar view with tasks listed for the selected day.',
    title: 'Calendar',
    body: 'A full month of due dates, with each day’s tasks a click away.',
  },
  {
    id: 'timer',
    src: focusShot,
    alt: 'The focus timer view showing a running 25-minute session and the sessions completed today.',
    title: 'Focus timer',
    body: 'Twenty-five minutes of single-tasking, with completed sessions counted.',
  },
  {
    id: 'stats',
    src: statsShot,
    alt: 'The progress overview with completion rate, tasks by day, habit check-ins and category breakdown.',
    title: 'Progress',
    body: 'Completion rate, tasks by day and habit consistency over time.',
  },
  {
    id: 'backup',
    src: backupShot,
    alt: 'The backup and restore screen with export and import controls.',
    title: 'Backup',
    body: 'Export a JSON copy whenever you like, and import it back in seconds.',
  },
]

const BENEFITS = [
  {
    id: 'private',
    title: 'Private by default',
    body: 'Tasks, habits, notes and settings are stored in this browser’s local storage. There is no server, no account and nothing uploaded anywhere.',
  },
  {
    id: 'quiet',
    title: 'No sign-up, no tracking',
    body: 'The planner opens and works immediately: no email, no password, no third-party analytics, no remote fonts and no trackers.',
  },
  {
    id: 'offline',
    title: 'Ready when you are offline',
    body: 'Install it from your browser once and the app shell is cached, so it keeps opening on a plane, a train or a flaky connection.',
  },
  {
    id: 'portable',
    title: 'Your data stays portable',
    body: 'Export a JSON backup at any time and import it on another device. Backups made with earlier versions are still accepted.',
  },
  {
    id: 'responsive',
    title: 'Built for every screen',
    body: 'A mobile-first layout with a bottom bar, a drawer for menus in between, and a full sidebar on desktop.',
  },
]

function BrandMark() {
  return (
    <span className="lp-mark" aria-hidden="true">
      <svg viewBox="0 0 32 32" focusable="false">
        <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="16" cy="16" r="5" />
          <path d="M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2 2M22.5 22.5l2 2M7.5 24.5l2-2M22.5 9.5l2-2" />
        </g>
      </svg>
    </span>
  )
}

function scrollToSection(event) {
  const id = event.currentTarget.getAttribute('data-scroll')
  const target = id ? document.getElementById(id) : null
  if (!target) return
  event.preventDefault()
  target.scrollIntoView({ block: 'start' })
  if (window.history.replaceState) window.history.replaceState(null, '', window.location.pathname)
}

export function LandingPage() {
  return (
    <div className="landing">
      <header className="lp-header">
        <div className="lp-shell lp-header-inner">
          <a className="lp-brand" href={DEMO_HREF} aria-label="My Daily Planner — open the planner">
            <BrandMark />
            <span className="lp-brand-text">My Daily Planner</span>
          </a>
          <nav className="lp-nav" aria-label="Landing page sections">
            <a href="#features" data-scroll="features" onClick={scrollToSection}>
              Features
            </a>
            <a href="#preview" data-scroll="preview" onClick={scrollToSection}>
              Preview
            </a>
            <a href="#benefits" data-scroll="benefits" onClick={scrollToSection}>
              Why it works
            </a>
          </nav>
          <a className="lp-button lp-button-primary lp-header-cta" href={DEMO_HREF}>
            Live Demo
            <ArrowRightIcon width="16" height="16" />
          </a>
        </div>
      </header>

      <main id="landing-main" className="lp-main">
        <section className="lp-hero" aria-labelledby="lp-hero-title">
          <div className="lp-shell lp-hero-inner">
            <div className="lp-hero-copy">
              <p className="lp-pill">
                <span className="lp-pill-dot" aria-hidden="true" />
                Private by design · no account needed
              </p>
              <h1 id="lp-hero-title" className="lp-hero-title">
                My Daily <span className="lp-hero-accent">Planner</span>
              </h1>
              <p className="lp-hero-tagline">
                A calm, private planner for your tasks, habits and focused work — designed so today
                feels doable, and stored entirely in your own browser.
              </p>
              <div className="lp-hero-actions">
                <a className="lp-button lp-button-primary lp-button-lg" href={DEMO_HREF}>
                  Live Demo
                  <ArrowRightIcon width="18" height="18" />
                </a>
                <a
                  className="lp-button lp-button-quiet lp-button-lg"
                  href="#features"
                  data-scroll="features"
                  onClick={scrollToSection}
                >
                  See what’s inside
                </a>
              </div>
              <ul className="lp-trust">
                <li>
                  <CheckIcon width="14" height="14" />
                  No sign-up
                </li>
                <li>
                  <CheckIcon width="14" height="14" />
                  Works offline
                </li>
                <li>
                  <CheckIcon width="14" height="14" />
                  Data stays on this device
                </li>
              </ul>
            </div>

            <figure className="lp-hero-figure">
              <div className="lp-window">
                <div className="lp-window-bar" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <em>App preview</em>
                </div>
                <img
                  src={dashboardShot}
                  alt="The planner dashboard with today’s tasks, habit check-ins and focus progress."
                  width="1400"
                  height="944"
                  fetchPriority="high"
                />
              </div>
              <figcaption>
                A live look at the dashboard — today’s tasks, habit streaks and the next focus
                session.
              </figcaption>
            </figure>
          </div>
        </section>

        <section id="features" className="lp-section" aria-labelledby="lp-features-title">
          <div className="lp-shell">
            <div className="lp-section-head">
              <p className="lp-eyebrow">Key features</p>
              <h2 id="lp-features-title">Six tools, one quiet workspace</h2>
              <p className="lp-lede">
                Everything listed here already lives in the planner — no roadmap, no waiting list.
                Each view shares the same tasks and the same browser storage.
              </p>
            </div>

            <div className="lp-feature-grid">
              {FEATURES.map((feature) => {
                const Icon = feature.icon
                return (
                  <article className="lp-feature" key={feature.id}>
                    <span className={`lp-feature-icon tone-${feature.tone}`}>
                      <Icon width="20" height="20" />
                    </span>
                    <h3>{feature.title}</h3>
                    <p>{feature.body}</p>
                  </article>
                )
              })}
            </div>

            <div className="lp-extras">
              <p className="lp-extras-title">Also included</p>
              <ul>
                {EXTRAS.map((extra) => {
                  const Icon = extra.icon
                  return (
                    <li key={extra.label}>
                      <Icon width="15" height="15" />
                      {extra.label}
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        </section>

        <section id="preview" className="lp-section lp-section-tint" aria-labelledby="lp-preview-title">
          <div className="lp-shell">
            <div className="lp-section-head">
              <p className="lp-eyebrow">Screenshots</p>
              <h2 id="lp-preview-title">The app, exactly as it looks</h2>
              <p className="lp-lede">
                Real screens from the planner on desktop — the same views you get after pressing
                Live Demo.
              </p>
            </div>

            <div className="lp-gallery">
              {GALLERY.map((shot) => (
                <figure className={`lp-shot${shot.wide ? ' lp-shot-wide' : ''}`} key={shot.id}>
                  <div className="lp-shot-frame">
                    <img src={shot.src} alt={shot.alt} loading="lazy" decoding="async" />
                  </div>
                  <figcaption>
                    <span className="lp-shot-title">{shot.title}</span>
                    <span className="lp-shot-body">{shot.body}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section id="benefits" className="lp-section" aria-labelledby="lp-benefits-title">
          <div className="lp-shell lp-benefits-inner">
            <div className="lp-benefits-copy">
              <p className="lp-eyebrow">Benefits</p>
              <h2 id="lp-benefits-title">Small app, few promises</h2>
              <p className="lp-lede">
                My Daily Planner is a client-only static site. That one decision shapes everything
                below — and it is the reason your data can stay yours.
              </p>
              <a
                className="lp-text-link"
                href="#preview"
                data-scroll="preview"
                onClick={scrollToSection}
              >
                Jump to the screenshots
                <ArrowRightIcon width="15" height="15" />
              </a>
            </div>

            <ol className="lp-benefit-list">
              {BENEFITS.map((benefit, index) => (
                <li key={benefit.id}>
                  <span className="lp-benefit-index" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h3>{benefit.title}</h3>
                    <p>{benefit.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="lp-section lp-cta-section" aria-labelledby="lp-cta-title">
          <div className="lp-shell">
            <div className="lp-cta">
              <div className="lp-cta-copy">
                <p className="lp-cta-eyebrow">Start now</p>
                <h2 id="lp-cta-title">Your day, already organised</h2>
                <p>
                  Open the planner and add your first task. It takes a few seconds, needs no
                  account, and saves to this browser as you go.
                </p>
              </div>
              <div className="lp-cta-actions">
                <a className="lp-button lp-button-light lp-button-lg" href={DEMO_HREF}>
                  Live Demo
                  <ArrowRightIcon width="18" height="18" />
                </a>
                <p className="lp-cta-note">Your existing planner data is untouched.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-shell lp-footer-inner">
          <div className="lp-footer-brand">
            <a className="lp-brand" href={DEMO_HREF}>
              <BrandMark />
              <span className="lp-brand-text">My Daily Planner</span>
            </a>
            <p>A calm, private daily planner. Version 1.0.0 · runs entirely in your browser.</p>
          </div>
          <nav className="lp-footer-nav" aria-label="Footer">
            <a href="#features" data-scroll="features" onClick={scrollToSection}>
              Features
            </a>
            <a href="#preview" data-scroll="preview" onClick={scrollToSection}>
              Preview
            </a>
            <a href="#benefits" data-scroll="benefits" onClick={scrollToSection}>
              Benefits
            </a>
            <a href={DEMO_HREF}>Live Demo</a>
          </nav>
        </div>
      </footer>
    </div>
  )
}
