import { NoteIcon } from './Icons.jsx'

export function NotesPanel({ notes, onChange }) {
  return (
    <section className="panel notes-panel" aria-label="Quick notes">
      <div className="panel-head">
        <h2>
          <NoteIcon size={16} /> Quick notes
        </h2>
        <span className="panel-hint">Saved automatically</span>
      </div>
      <label className="sr-only" htmlFor="quick-notes">
        Quick notes
      </label>
      <textarea
        id="quick-notes"
        className="notes-input"
        rows={6}
        maxLength={2000}
        value={notes}
        placeholder="Jot down a reminder, a phone number, or an idea for later…"
        onChange={(event) => onChange(event.target.value)}
      />
      <p className="notes-count">{notes.length} / 2000 characters</p>
    </section>
  )
}
