import { BellIcon } from './Icons.jsx'

export function NotificationBell({ items, hasUpdates, open, onToggle, onClose, onNavigate }) {
  return (
    <div className="notification-wrap">
      <button
        type="button"
        className={`round-button notification-button ${open ? 'is-open' : ''}`}
        aria-label="Notifications"
        aria-expanded={open}
        aria-controls="notifications-panel"
        onClick={onToggle}
      >
        <BellIcon size={19} />
        {hasUpdates ? <span className="notification-dot" aria-hidden="true" /> : null}
      </button>

      {open ? (
        <>
          <button
            type="button"
            className="popover-scrim"
            aria-label="Close notifications"
            onClick={onClose}
          />
          <section
            id="notifications-panel"
            className="notification-panel"
            aria-label="Notifications"
          >
            <div className="notification-head">
              <div>
                <p className="eyebrow">Today</p>
                <h2>Your updates</h2>
              </div>
              <span className="status-pill">Local only</span>
            </div>
            <div className="notification-list">
              {items.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="notification-item"
                    onClick={() => {
                      onClose()
                      onNavigate(item.view)
                    }}
                  >
                    <span className={`notification-icon tone-${item.tone ?? 'mint'}`}>
                      <Icon size={17} />
                    </span>
                    <span className="notification-copy">
                      <strong>{item.title}</strong>
                      <span>{item.body}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        </>
      ) : null}
    </div>
  )
}
