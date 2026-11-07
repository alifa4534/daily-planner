import { MoonIcon, SunIcon } from './Icons.jsx'

export function ThemeToggle({ theme, onToggle }) {
  const isDark = theme === 'dark'
  const nextLabel = isDark ? 'light' : 'dark'

  return (
    <button
      type="button"
      className="round-button theme-toggle"
      onClick={onToggle}
      aria-pressed={isDark}
      aria-label={`Switch to ${nextLabel} mode`}
      title={`Switch to ${nextLabel} mode`}
    >
      {isDark ? <SunIcon size={17} /> : <MoonIcon size={17} />}
      <span className="sr-only">{isDark ? 'Light' : 'Dark'} mode</span>
    </button>
  )
}
