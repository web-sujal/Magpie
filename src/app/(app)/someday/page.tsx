'use client'

import { useEffect } from 'react'
import Planner from '@/features/days/components/planner'
import AppFrame from '@/features/shell/components/app-frame'
import { usePhone } from '@/features/shell/hooks/useMedia'
import SomedayIndex from '@/features/phone/components/someday-index'
import { useUI } from '@/features/shell/store'

/** Someday at full size; on the phone, the index of lists. */
const SomedayPage = () => {
  const phone = usePhone()
  useEffect(() => useUI.getState().set({ somedaySize: 'full' }), [])
  return <AppFrame>{phone ? <SomedayIndex /> : <Planner />}</AppFrame>
}

export default SomedayPage
