'use client'

import Planner from '@/features/days/components/planner'
import { usePhone } from '@/features/shell/hooks/useMedia'
import PhoneDays from '@/features/phone/components/phone-days'

const DaysPage = () => {
  const phone = usePhone()
  return phone ? <PhoneDays /> : <Planner />
}

export default DaysPage
