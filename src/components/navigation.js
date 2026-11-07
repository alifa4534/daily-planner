import {
  CalendarIcon,
  ChartIcon,
  DownloadIcon,
  HelpIcon,
  HomeIcon,
  ListIcon,
  NoteIcon,
  SettingsIcon,
  TimerIcon,
  UserIcon,
} from './Icons.jsx'

export const PRIMARY_NAV = [
  { id: 'home', label: 'Home', icon: HomeIcon },
  { id: 'tasks', label: 'Tasks', icon: ListIcon },
  { id: 'timer', label: 'Timer', icon: TimerIcon },
  { id: 'stats', label: 'Stats', icon: ChartIcon },
  { id: 'profile', label: 'Profile', icon: UserIcon },
]

export const MENU_NAV = [
  {
    group: 'Plan',
    items: [
      { id: 'home', label: 'Dashboard', icon: HomeIcon },
      { id: 'tasks', label: 'All Tasks', icon: ListIcon },
      { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
      { id: 'notes', label: 'Quick Notes', icon: NoteIcon },
      { id: 'stats', label: 'Progress Overview', icon: ChartIcon },
    ],
  },
  {
    group: 'Manage',
    items: [
      { id: 'backup', label: 'Backup & Restore', icon: DownloadIcon },
      { id: 'settings', label: 'Settings', icon: SettingsIcon },
      { id: 'help', label: 'Help & Support', icon: HelpIcon },
    ],
  },
]

/** Secondary screens still light up a related primary tab. */
export const NAV_PARENT = {
  home: 'home',
  tasks: 'tasks',
  timer: 'timer',
  stats: 'stats',
  profile: 'profile',
  calendar: 'home',
  notes: 'home',
  backup: 'profile',
  settings: 'profile',
  help: 'profile',
}

export const VIEW_IDS = [
  'home',
  'tasks',
  'timer',
  'stats',
  'profile',
  'calendar',
  'notes',
  'backup',
  'settings',
  'help',
]
