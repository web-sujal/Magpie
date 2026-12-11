'use client'

import { useEffect } from 'react'
import Planner from '@/features/days/components/planner'
import AppFrame from '@/features/shell/components/app-frame'
import { useUI } from '@/features/shell/store'

const DaysPage = () => {
  // Coming back from full-size Someday: show the days again.
  useEffect(() => {
    if (useUI.getState().somedaySize === 'full') useUI.getState().set({ somedaySize: 'half' })
  }, [])
  return (
    <AppFrame>
      <Planner />
    </AppFrame>
  )
}

export default DaysPage
