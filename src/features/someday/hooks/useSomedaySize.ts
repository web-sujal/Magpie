'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useCallback } from 'react'
import { useUI, type SomedaySize, type UIPatch } from '@/features/shell/store'

/**
 * Full size is the /someday page (the rail's Someday), so it survives settings loading and reloads.
 * Hidden and half are a saved preference for the days page.
 */
export const useSomedaySize = () => {
  const path = usePathname()
  const router = useRouter()
  const stored = useUI((s) => s.somedaySize)
  const size: SomedaySize = path === '/someday' ? 'full' : stored === 'full' ? 'half' : stored

  const setSize = useCallback(
    (next: SomedaySize, patch: UIPatch = {}) => {
      if (next === 'full') {
        useUI.getState().set(patch)
        if (path !== '/someday') router.push('/someday')
        return
      }
      useUI.getState().set({ ...patch, somedaySize: next })
      if (path === '/someday') router.push('/')
    },
    [path, router],
  )

  return [size, setSize] as const
}
