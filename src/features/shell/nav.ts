'use client'

import { Archive, CalendarDays, type LucideIcon } from 'lucide-react'
import { useSetting } from '@/features/settings/hooks/useSetting'

export type NavKey = 'days' | 'someday'
export type NavItem = { key: NavKey; href: string; label: string; icon: LucideIcon }

/** Habits, People and Movies join here once they are designed. Days is always on. */
export const NAV: NavItem[] = [
  { key: 'days', href: '/', label: 'Days', icon: CalendarDays },
  { key: 'someday', href: '/someday', label: 'Someday', icon: Archive },
]

export const DEFAULT_DOCK: NavKey[] = ['days', 'someday']

/** The items switched on in Settings. Switching off hides, never deletes. */
export const useNavItems = () => {
  const [dock, setDock] = useSetting<NavKey[]>('dock', DEFAULT_DOCK)
  const items = NAV.filter((n) => n.key === 'days' || dock.includes(n.key))
  return { items, dock, setDock }
}
