import { MoonIcon, SunIcon } from './Icons.jsx'

export function ThemeToggle({ theme, onToggle }) {
  const isDark = theme === 'dark'
  const nextLabel = isDark ? 'light' : 'dark'

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={onToggle}
      aria-pressed={isDark}
      aria-label={`Switch to ${nextLabel} mode`}
      title={`Switch to ${nextLabel} mode`}
    >
      {isDark ? <SunIcon size={15} /> : <MoonIcon size={15} />}
      <span>{isDark ? 'Light' : 'Dark'}</span>
    </button>
  )
}
