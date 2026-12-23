'use client'

import { Archive, CalendarDays, CheckCircle, type IconComponent } from '@/components/icons'
import { useSetting } from '@/features/settings/hooks/useSetting'

export type NavKey = 'days' | 'someday' | 'check-in'
export type NavItem = { key: NavKey; href: string; label: string; icon: IconComponent }

/** Habits, People and Movies join here once they are designed. Days is always on. */
export const NAV: NavItem[] = [
  { key: 'days', href: '/', label: 'Days', icon: CalendarDays },
  { key: 'someday', href: '/someday', label: 'Someday', icon: Archive },
  { key: 'check-in', href: '/check-in', label: 'Check-in', icon: CheckCircle },
]

/** The items not switched off in Settings. Kept as what is off, so a new page shows up by itself. Off hides, never deletes. */
export const useNavItems = () => {
  const [off, setOff] = useSetting<NavKey[]>('navOff', [])
  const isOn = (key: NavKey) => key === 'days' || !off.includes(key)
  const toggle = (key: NavKey, on: boolean) => setOff(on ? off.filter((k) => k !== key) : [...off, key])
  return { items: NAV.filter((n) => isOn(n.key)), isOn, toggle }
}
