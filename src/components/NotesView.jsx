import { PageHeader } from './PageHeader.jsx'
import { NotesPanel } from './NotesPanel.jsx'
import { NoteIcon } from './Icons.jsx'

export function NotesView({ notes, onChange }) {
  return (
    <div className="notes-view">
      <PageHeader
        eyebrow="A place for loose thoughts"
        title="Quick notes"
        subtitle="Reminders, numbers, small ideas. Saved automatically on this device."
      />
      <div className="notes-layout">
        <NotesPanel notes={notes} onChange={onChange} />
        <aside className="card notes-aside">
          <span className="heading-icon tone-lavender"><NoteIcon size={18} /></span>
          <h2>Keep it light</h2>
          <p>
            These notes are for the things that do not need a checkbox yet. They share the same
            private storage as your tasks and travel with your JSON backup.
          </p>
          <p className="notes-aside-meta">Up to 2,000 characters · no account needed</p>
        </aside>
      </div>
    </div>
  )
}
