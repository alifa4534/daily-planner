import { CalendarIcon, MenuIcon } from './Icons.jsx'
import { InstallPrompt } from './InstallPrompt.jsx'
import { ThemeToggle } from './ThemeToggle.jsx'
import { NotificationBell } from './NotificationBell.jsx'
import { formatLongDate, greetingForHour } from '../lib/date.js'

export function TopBar({
  now,
  profileName,
  theme,
  onToggleTheme,
  onOpenMenu,
  notifications,
  notificationsOpen,
  onToggleNotifications,
  onCloseNotifications,
  onNavigate,
}) {
  return (
    <header className="topbar">
      <button type="button" className="round-button menu-button" aria-label="Open menu" onClick={onOpenMenu}>
        <MenuIcon size={21} />
      </button>

      <div className="topbar-greeting">
        <p className="greeting">
          {greetingForHour(now.getHours())}, <strong>{profileName}</strong>
        </p>
        <p className="today-line">
          <CalendarIcon size={12} />
          {formatLongDate(now)}
        </p>
        <p className="topbar-motto">One quiet step at a time.</p>
      </div>

      <div className="topbar-actions">
        <InstallPrompt />
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        <NotificationBell
          items={notifications.items}
          hasUpdates={notifications.hasUpdates}
          open={notificationsOpen}
          onToggle={onToggleNotifications}
          onClose={onCloseNotifications}
          onNavigate={onNavigate}
        />
      </div>
    </header>
  )
}
