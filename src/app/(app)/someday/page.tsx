'use client'

import { useEffect } from 'react'
import Planner from '@/features/days/components/planner'
import AppFrame from '@/features/shell/components/app-frame'
import { useUI } from '@/features/shell/store'

/** Someday at full size (the phone index comes in step 9). */
const SomedayPage = () => {
  useEffect(() => useUI.getState().set({ somedaySize: 'full' }), [])
  return (
    <AppFrame>
      <Planner />
    </AppFrame>
  )
}

export default SomedayPage
