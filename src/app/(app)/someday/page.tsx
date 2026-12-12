'use client'

import Planner from '@/features/days/components/planner'
import AppFrame from '@/features/shell/components/app-frame'
import { usePhone } from '@/features/shell/hooks/useMedia'
import SomedayIndex from '@/features/phone/components/someday-index'

/** Someday at full size; on the phone, the index of lists. */
const SomedayPage = () => {
  const phone = usePhone()
  return <AppFrame>{phone ? <SomedayIndex /> : <Planner />}</AppFrame>
}

export default SomedayPage
