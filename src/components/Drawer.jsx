import { useEffect, useRef } from 'react'
import { CloseIcon, ChevronRightIcon, SunIcon, UserIcon } from './Icons.jsx'
import { MENU_NAV, NAV_PARENT } from './navigation.js'

export function Drawer({ open, view, profileName, initials, onClose, onNavigate }) {
  const panelRef = useRef(null)
  const closeRef = useRef(null)
  const restoreRef = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return undefined
    restoreRef.current = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab' || !panelRef.current) return
      const focusable = panelRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])',
      )
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      if (restoreRef.current instanceof HTMLElement) restoreRef.current.focus()
    }
  }, [open])

  if (!open) return null
  const active = NAV_PARENT[view] ?? view

  return (
    <div className="drawer-layer">
      <button type="button" className="drawer-scrim" aria-label="Close menu" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Menu" ref={panelRef}>
        <div className="drawer-head">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <SunIcon size={20} />
            </span>
            <div>
              <p className="brand-kicker">My Daily Planner</p>
              <p className="brand-subtitle">Make room for today</p>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="round-button"
            onClick={onClose}
            aria-label="Close menu"
          >
            <CloseIcon size={19} />
          </button>
        </div>

        <div className="drawer-body">
          {MENU_NAV.map((section) => (
            <section className="drawer-section" key={section.group}>
              <p className="drawer-label">{section.group}</p>
              <div className="drawer-links">
                {section.items.map((item) => {
                  const Icon = item.icon
                  const isCurrent = item.id === view || (item.id === active && view === item.id)
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`drawer-link ${isCurrent ? 'is-active' : ''}`}
                      onClick={() => onNavigate(item.id)}
                      aria-current={isCurrent ? 'page' : undefined}
                    >
                      <span className="drawer-link-icon">
                        <Icon size={19} />
                      </span>
                      <span>{item.label}</span>
                      <ChevronRightIcon size={16} />
                    </button>
                  )
                })}
              </div>
            </section>
          ))}
        </div>

        <button
          type="button"
          className="drawer-profile"
          onClick={() => onNavigate('profile')}
          aria-label={`Open profile for ${profileName}`}
        >
          <span className="avatar avatar-sm" aria-hidden="true">
            {initials || <UserIcon size={18} />}
          </span>
          <span className="drawer-profile-copy">
            <strong>{profileName}</strong>
            <span>Local profile · saved on this device</span>
          </span>
          <ChevronRightIcon size={17} />
        </button>
      </aside>
    </div>
  )
}
