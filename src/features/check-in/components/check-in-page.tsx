'use client'

import { LayoutGroup, motion, MotionConfig } from 'motion/react'
import { useEffect, useState } from 'react'
import { useUI } from '@/features/shell/store'
import { feedback } from '@/lib/feedback'
import { useCheckIn } from '../hooks/useCheckIn'
import { useDecide } from '../hooks/useDecide'
import Ahead from './ahead'
import AllClear from './all-clear'
import Burst from './burst'
import FirstDays from './first-days'
import Stuck from './stuck'
import VerdictPanel from './verdict-panel'

/** Check-in: how the week is going, what is stuck, and what to do about the days ahead. */
const CheckInPage = () => {
  const checkIn = useCheckIn()
  const { send, celebrated, openDay } = useDecide()
  const set = useUI((s) => s.set)
  const [party, setParty] = useState<string | null>(null)
  const news = checkIn?.news ?? null

  // Nothing here is selected the way a row on Days is.
  useEffect(() => set({ selection: null, editing: null, details: null }), [set])

  useEffect(() => {
    if (!news) return
    void celebrated(news).then(() => {
      setParty(news)
      feedback('done')
    })
  }, [news, celebrated])

  if (!checkIn) return null
  const { week, stuck, over } = checkIn
  const clear = !stuck.length && !over

  return (
    <MotionConfig reducedMotion="user" transition={{ type: 'spring', visualDuration: 0.3, bounce: 0.12 }}>
      <motion.div
        layoutScroll
        className="min-h-0 flex-1 overflow-x-clip overflow-y-auto lg:grid lg:grid-cols-2 lg:gap-[clamp(28px,3.6vw,60px)] lg:overflow-hidden"
      >
        <VerdictPanel checkIn={checkIn} />
        <motion.div
          layoutScroll
          className="px-4 pt-11 pb-[calc(124px+env(safe-area-inset-bottom))] lg:min-h-0 lg:overflow-y-auto lg:px-1 lg:pt-8 lg:pb-16"
        >
          <div className="mx-auto grid max-w-155 gap-14 lg:mx-0">
            <LayoutGroup>
              {week.verdict === 'first' ? (
                <>
                  {stuck.length > 0 && <Stuck checkIn={checkIn} onSend={send} />}
                  <FirstDays checkIn={checkIn} onOpen={openDay} />
                </>
              ) : week.verdict === 'strong' && clear ? (
                <AllClear checkIn={checkIn} onOpen={openDay} />
              ) : (
                <>
                  <Stuck checkIn={checkIn} onSend={send} />
                  <Ahead checkIn={checkIn} onSend={send} />
                </>
              )}
            </LayoutGroup>
          </div>
        </motion.div>
      </motion.div>
      {party && <Burst key={party} onDone={() => setParty(null)} />}
    </MotionConfig>
  )
}

export default CheckInPage
