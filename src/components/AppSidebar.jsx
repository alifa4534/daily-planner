import { ChevronRightIcon, UserIcon } from './Icons.jsx'
import { MENU_NAV, NAV_PARENT, PRIMARY_NAV } from './navigation.js'

export function AppSidebar({ view, profileName, initials, onNavigate }) {
  const active = NAV_PARENT[view] ?? view
  return (
    <aside className="app-sidebar">
      <div className="sidebar-brand">
        <span className="brand-mark brand-mark-lg" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2.5V5M12 19v2.5M4.6 4.6 6.4 6.4M17.6 17.6l1.8 1.8M2.5 12H5M19 12h2.5M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8" />
          </svg>
        </span>
        <div>
          <p className="brand-name">My Daily Planner</p>
          <p className="brand-subtitle">A softer way to plan</p>
        </div>
      </div>

      <nav className="sidebar-nav" aria-label="Main navigation">
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon
          const isActive = active === item.id
          return (
            <button
              key={item.id}
              type="button"
              className={`sidebar-link ${isActive ? 'is-active' : ''}`}
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={19} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="sidebar-menu">
        {MENU_NAV.map((section) => (
          <section key={section.group}>
            <p className="sidebar-label">{section.group}</p>
            {section.items
              .filter((item) => !PRIMARY_NAV.some((primary) => primary.id === item.id))
              .map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`sidebar-link sidebar-link-sm ${view === item.id ? 'is-active' : ''}`}
                    onClick={() => onNavigate(item.id)}
                    aria-current={view === item.id ? 'page' : undefined}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </button>
                )
              })}
          </section>
        ))}
      </div>

      <button
        type="button"
        className="sidebar-profile"
        onClick={() => onNavigate('profile')}
        aria-label={`Open profile for ${profileName}`}
      >
        <span className="avatar avatar-sm" aria-hidden="true">
          {initials || <UserIcon size={18} />}
        </span>
        <span>
          <strong>{profileName}</strong>
          <small>View profile</small>
        </span>
        <ChevronRightIcon size={16} />
      </button>
    </aside>
  )
}
