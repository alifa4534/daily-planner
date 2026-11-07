import { useState } from 'react'
import { PageHeader } from './PageHeader.jsx'
import {
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  MoonIcon,
  ResetIcon,
  SunIcon,
  UserIcon,
} from './Icons.jsx'
import { ConfirmDialog } from './Modal.jsx'
import { formatTime } from '../lib/date.js'

export function SettingsView({
  profileName,
  onSaveName,
  theme,
  onSetTheme,
  preferences,
  onPreferencesChange,
  onResetSettings,
}) {
  const [nameDraft, setNameDraft] = useState(profileName)
  const [nameStatus, setNameStatus] = useState('')
  const [resetOpen, setResetOpen] = useState(false)
  const [resetStatus, setResetStatus] = useState('')

  const trimmedName = nameDraft.trim().slice(0, 40)
  const nameIsDirty = trimmedName !== profileName.trim()

  function saveName(event) {
    event.preventDefault()
    if (!nameIsDirty) return
    onSaveName(trimmedName)
    setNameDraft(trimmedName)
    setNameStatus('Saved to this browser.')
  }

  function cancelNameEdit() {
    setNameDraft(profileName)
    setNameStatus('')
  }

  function confirmReset() {
    onResetSettings()
    setNameDraft('')
    setNameStatus('')
    setResetOpen(false)
    setResetStatus('Settings restored. Tasks, notes, habits, and focus history are unchanged.')
  }

  return (
    <div className="settings-view">
      <PageHeader
        eyebrow="Make it yours"
        title="Settings"
        subtitle="A few quiet preferences, stored only in this browser."
      />

      <div className="settings-stack">
        <section className="card settings-card" aria-labelledby="name-settings">
          <div className="settings-heading">
            <span className="heading-icon tone-sky"><UserIcon size={18} /></span>
            <div>
              <h2 id="name-settings">Your name</h2>
              <p>Used for the greeting and the initials on your profile.</p>
            </div>
          </div>

          <form className="settings-name-form" onSubmit={saveName}>
            <label className="field">
              <span>Display name</span>
              <input
                type="text"
                value={nameDraft}
                maxLength={40}
                placeholder="How should we greet you?"
                autoComplete="name"
                enterKeyHint="done"
                aria-describedby="display-name-help display-name-status"
                onChange={(event) => {
                  setNameDraft(event.target.value)
                  setNameStatus('')
                  setResetStatus('')
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape' && nameIsDirty) {
                    event.preventDefault()
                    cancelNameEdit()
                  }
                }}
              />
            </label>
            <div className="settings-name-meta">
              <span className="settings-note" id="display-name-help">
                Leave blank to be greeted as “friend”. Names stay on this device.
              </span>
              <span className="settings-name-count" aria-hidden="true">
                {nameDraft.length}/40
              </span>
            </div>
            <div className="settings-name-actions">
              <span
                className={`settings-save-status ${nameStatus ? 'is-visible' : ''}`}
                id="display-name-status"
                role="status"
                aria-live="polite"
              >
                {nameStatus ? <CheckIcon size={13} /> : null}
                {nameStatus}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-compact"
                onClick={cancelNameEdit}
                disabled={!nameIsDirty}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-compact" disabled={!nameIsDirty}>
                Save name
              </button>
            </div>
          </form>
        </section>

        <section className="card settings-card" aria-labelledby="theme-settings">
          <div className="settings-heading">
            <span className="heading-icon tone-lavender"><MoonIcon size={18} /></span>
            <div>
              <h2 id="theme-settings">Appearance</h2>
              <p>Choose the light that feels right today.</p>
            </div>
          </div>
          <div className="theme-choices" role="group" aria-label="Color theme">
            <button
              type="button"
              className={`theme-choice ${theme === 'light' ? 'is-active' : ''}`}
              onClick={() => onSetTheme('light')}
              aria-pressed={theme === 'light'}
            >
              <span className="theme-choice-swatch theme-choice-light" aria-hidden="true" />
              <span><strong>Light</strong><small>Soft morning paper</small></span>
              {theme === 'light' ? <CheckIcon size={16} /> : null}
            </button>
            <button
              type="button"
              className={`theme-choice ${theme === 'dark' ? 'is-active' : ''}`}
              onClick={() => onSetTheme('dark')}
              aria-pressed={theme === 'dark'}
            >
              <span className="theme-choice-swatch theme-choice-dark" aria-hidden="true" />
              <span><strong>Dark</strong><small>Quiet evening room</small></span>
              {theme === 'dark' ? <CheckIcon size={16} /> : null}
            </button>
          </div>
          <p className="settings-note">The sun and moon button in the header switches themes too.</p>
        </section>

        <section className="card settings-card" aria-labelledby="format-settings">
          <div className="settings-heading">
            <span className="heading-icon tone-mint"><ClockIcon size={18} /></span>
            <div>
              <h2 id="format-settings">Time &amp; week</h2>
              <p>Small formatting choices for dates and schedules.</p>
            </div>
          </div>

          <div className="settings-preference-list">
            <div className="settings-preference">
              <div className="settings-preference-copy">
                <h3 id="time-format-label">Time format</h3>
                <p>
                  {preferences.timeFormat === '24h'
                    ? `Example: ${formatTime('13:05', '24h')}`
                    : `Example: ${formatTime('13:05', '12h')}`}
                </p>
              </div>
              <div className="settings-segment" role="group" aria-labelledby="time-format-label">
                <button
                  type="button"
                  className={preferences.timeFormat === '12h' ? 'is-active' : ''}
                  aria-pressed={preferences.timeFormat === '12h'}
                  onClick={() => {
                    onPreferencesChange({ timeFormat: '12h' })
                    setResetStatus('')
                  }}
                >
                  12-hour
                </button>
                <button
                  type="button"
                  className={preferences.timeFormat === '24h' ? 'is-active' : ''}
                  aria-pressed={preferences.timeFormat === '24h'}
                  onClick={() => {
                    onPreferencesChange({ timeFormat: '24h' })
                    setResetStatus('')
                  }}
                >
                  24-hour
                </button>
              </div>
            </div>

            <div className="settings-preference">
              <div className="settings-preference-copy">
                <h3 id="week-start-label">Week starts on</h3>
                <p>Used by weekly overviews and the calendar grid.</p>
              </div>
              <div className="settings-segment" role="group" aria-labelledby="week-start-label">
                <button
                  type="button"
                  className={preferences.weekStartsOn === 0 ? 'is-active' : ''}
                  aria-pressed={preferences.weekStartsOn === 0}
                  onClick={() => {
                    onPreferencesChange({ weekStartsOn: 0 })
                    setResetStatus('')
                  }}
                >
                  Sunday
                </button>
                <button
                  type="button"
                  className={preferences.weekStartsOn === 1 ? 'is-active' : ''}
                  aria-pressed={preferences.weekStartsOn === 1}
                  onClick={() => {
                    onPreferencesChange({ weekStartsOn: 1 })
                    setResetStatus('')
                  }}
                >
                  Monday
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="card settings-card" aria-labelledby="privacy-settings">
          <div className="settings-heading">
            <span className="heading-icon tone-mint"><SunIcon size={18} /></span>
            <div>
              <h2 id="privacy-settings">Private by design</h2>
              <p>No account, cloud sync, or external service.</p>
            </div>
          </div>
          <p className="settings-copy">
            Everything in this planner lives in this browser’s local storage. Nothing is
            uploaded, and no account is required.
          </p>
          <ul className="settings-storage-list">
            <li><strong>Tasks &amp; notes</strong><span>Your list, due dates, and quick notes</span></li>
            <li><strong>Habits &amp; focus</strong><span>Check-ins and completed focus sessions</span></li>
            <li><strong>Profile &amp; preferences</strong><span>Name, theme, time format, and week start</span></li>
          </ul>
          <p className="settings-note">
            Clearing this site’s data removes all of it. Export a backup from Profile first if
            you need a copy.
          </p>
          <p className="settings-note">My Daily Planner · local-first · version 1.0</p>
        </section>

        <section className="card settings-card settings-reset-card" aria-labelledby="reset-settings">
          <div className="settings-heading">
            <span className="heading-icon tone-peach"><ResetIcon size={18} /></span>
            <div>
              <h2 id="reset-settings">Reset settings</h2>
              <p>Return your name, theme, and display preferences to their defaults.</p>
            </div>
          </div>
          <div className="settings-reset-row">
            <p>
              Your tasks, notes, habits, and focus history will not be touched.
            </p>
            <button
              type="button"
              className="btn btn-ghost settings-reset-button"
              onClick={() => setResetOpen(true)}
            >
              Reset settings
            </button>
          </div>
          <p className="settings-reset-status" role="status" aria-live="polite">
            {resetStatus}
          </p>
        </section>
      </div>

      {resetOpen ? (
        <ConfirmDialog
          title="Reset settings?"
          message="Your display name will be cleared, and the theme, time format, and week start will return to their defaults. Your tasks, notes, habits, and focus history will stay exactly as they are."
          confirmLabel="Reset settings"
          onConfirm={confirmReset}
          onCancel={() => setResetOpen(false)}
        />
      ) : null}
    </div>
  )
}
