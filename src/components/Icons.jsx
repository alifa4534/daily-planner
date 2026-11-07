const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

function Svg({ children, size = 18, ...rest }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      {...base}
      {...rest}
    >
      {children}
    </svg>
  )
}

export const PlusIcon = (props) => (
  <Svg {...props}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
)

export const CheckIcon = (props) => (
  <Svg {...props}>
    <path d="m5 12.5 4.5 4.5L19 7" />
  </Svg>
)

export const PencilIcon = (props) => (
  <Svg {...props}>
    <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z" />
    <path d="m14.5 5.5 3 3" />
  </Svg>
)

export const TrashIcon = (props) => (
  <Svg {...props}>
    <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" />
    <path d="M10 11v5M14 11v5" />
  </Svg>
)

export const CalendarIcon = (props) => (
  <Svg {...props}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
    <path d="M8 3.5V6M16 3.5V6M3.5 10h17" />
  </Svg>
)

export const ClockIcon = (props) => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </Svg>
)

export const DownloadIcon = (props) => (
  <Svg {...props}>
    <path d="M12 4v11M8 11.5l4 4 4-4M4.5 19.5h15" />
  </Svg>
)

export const UploadIcon = (props) => (
  <Svg {...props}>
    <path d="M12 16V5M8 8.5l4-4 4 4M4.5 19.5h15" />
  </Svg>
)

export const NoteIcon = (props) => (
  <Svg {...props}>
    <path d="M5 3.5h14v11l-5 6H5z" />
    <path d="M14 20.5v-6h5M8.5 8h7M8.5 11.5h4" />
  </Svg>
)

export const CloseIcon = (props) => (
  <Svg {...props}>
    <path d="m6 6 12 12M18 6 6 18" />
  </Svg>
)

export const SunIcon = (props) => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5V5M12 19v2.5M4.6 4.6 6.4 6.4M17.6 17.6l1.8 1.8M2.5 12H5M19 12h2.5M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8" />
  </Svg>
)

export const AlertIcon = (props) => (
  <Svg {...props}>
    <path d="M12 4 3 20h18L12 4Z" />
    <path d="M12 10v4.5M12 17.5v.1" />
  </Svg>
)

export const ListIcon = (props) => (
  <Svg {...props}>
    <path d="M9 6h11M9 12h11M9 18h11" />
    <path d="M4 6h.1M4 12h.1M4 18h.1" />
  </Svg>
)

export const FlagIcon = (props) => (
  <Svg {...props}>
    <path d="M6 21V4M6 4h11l-2 4 2 4H6" />
  </Svg>
)

export const TagIcon = (props) => (
  <Svg {...props}>
    <path d="M4 4h7.6a2 2 0 0 1 1.4.6l7 7a2 2 0 0 1 0 2.8l-5.6 5.6a2 2 0 0 1-2.8 0l-7-7A2 2 0 0 1 4 11.6Z" />
    <path d="M8.5 8.5h.1" />
  </Svg>
)

export const MoonIcon = (props) => (
  <Svg {...props}>
    <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
  </Svg>
)

export const SearchIcon = (props) => (
  <Svg {...props}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4 4" />
  </Svg>
)

export const MenuIcon = (props) => (
  <Svg {...props}>
    <path d="M4 7h16M4 12h11M4 17h16" />
  </Svg>
)

export const BellIcon = (props) => (
  <Svg {...props}>
    <path d="M18 9a6 6 0 0 0-12 0c0 6-2 7-2 7h16s-2-1-2-7" />
    <path d="M10 20h4" />
  </Svg>
)

export const HomeIcon = (props) => (
  <Svg {...props}>
    <path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
    <path d="M9 21v-7h6v7" />
  </Svg>
)

export const TasksIcon = (props) => (
  <Svg {...props}>
    <rect x="4" y="4" width="16" height="16" rx="4" />
    <path d="m8 12 2.5 2.5L16 9" />
  </Svg>
)

export const TimerIcon = (props) => (
  <Svg {...props}>
    <circle cx="12" cy="13" r="8" />
    <path d="M12 9v4l2.5 1.5M9 2h6" />
  </Svg>
)

export const ChartIcon = (props) => (
  <Svg {...props}>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </Svg>
)

export const UserIcon = (props) => (
  <Svg {...props}>
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5 20c.7-4 3.2-6 7-6s6.3 2 7 6" />
  </Svg>
)

export const SettingsIcon = (props) => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4v-.2a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" />
  </Svg>
)

export const HelpIcon = (props) => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.6 9a2.5 2.5 0 0 1 4.9.7c0 1.8-2.5 2-2.5 3.8M12 17.5v.1" />
  </Svg>
)

export const BookIcon = (props) => (
  <Svg {...props}>
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5Z" />
    <path d="M4 5.5v16M8 7h8M8 11h6" />
  </Svg>
)

export const ExerciseIcon = (props) => (
  <Svg {...props}>
    <path d="M6.5 8.5v7M3.5 10v4M17.5 8.5v7M20.5 10v4M6.5 12h11" />
  </Svg>
)

export const WaterIcon = (props) => (
  <Svg {...props}>
    <path d="M12 3.5c3.2 3.8 5.5 6.4 5.5 9.5a5.5 5.5 0 1 1-11 0c0-3.1 2.3-5.7 5.5-9.5Z" />
  </Svg>
)

export const MeditationIcon = (props) => (
  <Svg {...props}>
    <circle cx="12" cy="5.5" r="2" />
    <path d="M12 9v5M7 12c1.5 2 3 3 5 3s3.5-1 5-3M5 20c2-2.2 4.3-3 7-3s5 .8 7 3" />
  </Svg>
)

export const FlameIcon = (props) => (
  <Svg {...props}>
    <path d="M12 3c1 4-3 5-3 9a3 3 0 0 0 6 0c0-1.2-.4-2-1-3 3 1 4 3.4 4 6a6 6 0 0 1-12 0c0-4.5 4-7 6-12Z" />
  </Svg>
)

export const PlayIcon = (props) => (
  <Svg {...props}>
    <path d="m9 6 9 6-9 6Z" />
  </Svg>
)

export const PauseIcon = (props) => (
  <Svg {...props}>
    <path d="M9 6v12M15 6v12" />
  </Svg>
)

export const ResetIcon = (props) => (
  <Svg {...props}>
    <path d="M4 5v5h5" />
    <path d="M5.5 14a7 7 0 1 0 .8-7L4 10" />
  </Svg>
)

export const ChevronRightIcon = (props) => (
  <Svg {...props}>
    <path d="m9 5 7 7-7 7" />
  </Svg>
)

export const ChevronLeftIcon = (props) => (
  <Svg {...props}>
    <path d="m15 5-7 7 7 7" />
  </Svg>
)

export const ChevronDownIcon = (props) => (
  <Svg {...props}>
    <path d="m6 9 6 6 6-6" />
  </Svg>
)

export const ArrowRightIcon = (props) => (
  <Svg {...props}>
    <path d="M4 12h15M14 7l5 5-5 5" />
  </Svg>
)

export const SparkleIcon = (props) => (
  <Svg {...props}>
    <path d="M12 3v4M12 17v4M5 12H3M21 12h-2M7 7 5.5 5.5M18.5 18.5 17 17M17 7l1.5-1.5M5.5 18.5 7 17" />
    <circle cx="12" cy="12" r="2.5" />
  </Svg>
)
