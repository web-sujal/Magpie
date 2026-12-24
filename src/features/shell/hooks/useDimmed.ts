'use client'

import { usePathname } from 'next/navigation'
import { useTheme } from '@/features/settings/hooks/useTheme'
import { useUI } from '../store'
import { usePhone } from './useMedia'

/** One day at a time on the light theme: everything around its card is dimmed, so only the day is bright. */
export const useDimmed = () => {
  const oneDay = useUI((s) => s.daysShown) === 1
  const { resolved } = useTheme()
  const phone = usePhone()
  return usePathname() === '/' && oneDay && resolved === 'light' && !phone
}
