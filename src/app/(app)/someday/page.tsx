'use client'

import Planner from '@/features/days/components/planner'
import { usePhone } from '@/features/shell/hooks/useMedia'
import SomedayIndex from '@/features/phone/components/someday-index'

/** Someday at full size; on the phone, the index of lists. */
const SomedayPage = () => {
  const phone = usePhone()
  return phone ? <SomedayIndex /> : <Planner />
}

export default SomedayPage
