'use client'

import Planner from '@/features/days/components/planner'
import AppFrame from '@/features/shell/components/app-frame'
import { usePhone } from '@/features/shell/hooks/useMedia'
import PhoneDays from '@/features/phone/components/phone-days'

const DaysPage = () => {
  const phone = usePhone()
  return <AppFrame>{phone ? <PhoneDays initial="M" /> : <Planner />}</AppFrame>
}

export default DaysPage
