'use client'

import { useEffect } from 'react'
import Planner from '@/features/days/components/planner'
import AppFrame from '@/features/shell/components/app-frame'
import { usePhone } from '@/features/shell/hooks/useMedia'
import PhoneDays from '@/features/phone/components/phone-days'
import { useUI } from '@/features/shell/store'

const DaysPage = () => {
  const phone = usePhone()
  // Coming back from full-size Someday: show the days again.
  useEffect(() => {
    if (useUI.getState().somedaySize === 'full') useUI.getState().set({ somedaySize: 'half' })
  }, [])
  return <AppFrame>{phone ? <PhoneDays initial="M" /> : <Planner />}</AppFrame>
}

export default DaysPage
