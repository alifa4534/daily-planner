import { useRef } from 'react'
import { DownloadIcon, UploadIcon, AlertIcon } from './Icons.jsx'

export function DataPanel({ onExport, onImportFile, importError, onDismissError }) {
  const fileInputRef = useRef(null)

  return (
    <section className="panel data-panel" aria-label="Backup and restore">
      <div className="panel-head">
        <h2>Backup &amp; restore</h2>
      </div>
      <p className="data-copy">
        Your tasks live only in this browser. Export a JSON backup before clearing browser data or
        moving to another device.
      </p>
      <div className="data-actions">
        <button type="button" className="btn btn-soft" onClick={onExport}>
          <DownloadIcon size={16} />
          Export data
        </button>
        <button
          type="button"
          className="btn btn-soft"
          onClick={() => fileInputRef.current?.click()}
        >
          <UploadIcon size={16} />
          Import data
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="visually-hidden-input"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) onImportFile(file)
            event.target.value = ''
          }}
        />
      </div>

      {importError ? (
        <div className="inline-alert" role="alert">
          <AlertIcon size={16} />
          <p>{importError}</p>
          <button
            type="button"
            className="alert-dismiss"
            onClick={onDismissError}
            aria-label="Dismiss import error"
          >
            ×
          </button>
        </div>
      ) : null}
    </section>
  )
}
