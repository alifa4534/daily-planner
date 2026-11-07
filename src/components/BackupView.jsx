import { PageHeader } from './PageHeader.jsx'
import { DataPanel } from './DataPanel.jsx'
import { DownloadIcon, UploadIcon } from './Icons.jsx'

export function BackupView({ onExport, onImportFile, importError, onDismissError, taskCount, noteLength }) {
  return (
    <div className="backup-view">
      <PageHeader
        eyebrow="Keep a copy"
        title="Backup & restore"
        subtitle="Your planner is private to this browser. A backup is your safety net."
      />
      <div className="backup-layout">
        <DataPanel
          onExport={onExport}
          onImportFile={onImportFile}
          importError={importError}
          onDismissError={onDismissError}
        />
        <aside className="card backup-summary">
          <span className="heading-icon tone-mint"><DownloadIcon size={18} /></span>
          <h2>What is included</h2>
          <p className="backup-count">{taskCount} task{taskCount === 1 ? '' : 's'} · {noteLength} note characters</p>
          <ul>
            <li>Tasks, categories, priorities, dates and completion</li>
            <li>Your quick notes</li>
            <li>Works with older backups that have no categories</li>
          </ul>
          <p className="notes-aside-meta">
            Habit check-ins and focus sessions stay in this browser and are not part of task
            backups.
          </p>
        </aside>
        <aside className="card backup-summary">
          <span className="heading-icon tone-peach"><UploadIcon size={18} /></span>
          <h2>Before you restore</h2>
          <p>
            Importing replaces the current tasks and notes. You will see a confirmation with a task
            count before anything changes. Export first if you want to keep both versions.
          </p>
        </aside>
      </div>
    </div>
  )
}
