import { PRIMARY_NAV, NAV_PARENT } from './navigation.js'

export function BottomNav({ view, onNavigate }) {
  const active = NAV_PARENT[view] ?? view
  return (
    <nav className="bottom-nav" aria-label="Primary navigation">
      {PRIMARY_NAV.map((item) => {
        const Icon = item.icon
        const isActive = item.id === active
        return (
          <button
            key={item.id}
            type="button"
            className={`bottom-nav-item ${isActive ? 'is-active' : ''}`}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => onNavigate(item.id)}
          >
            <span className="bottom-nav-icon">
              <Icon size={21} />
            </span>
            <span>{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
