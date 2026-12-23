'use client'

import { motion } from 'motion/react'
import { useEffect } from 'react'
import type { Day } from '@/domain/dates/dates'
import { useBackLayer } from '@/features/phone/hooks/useBackLayer'
import { usePhone } from '@/features/shell/hooks/useMedia'
import { cn } from '@/lib/cn'
import { weekday } from '../copy'
import type { Plan } from '../hooks/useCheckIn'
import type { Destination } from '../hooks/useDecide'

type Props = {
  title: string
  plans: Plan[]
  /** Days not offered: where it is now, and what another button already does. */
  without: Day[]
  adding: number
  limit: number
  today: Day
  /** Someday and Drop it too. */
  parking?: boolean
  onPick: (to: Destination) => void
  onCancel: () => void
}

const CHOICE = 'rounded-[8px] bg-bg px-0.5 leading-tight font-bold text-text transition-morph active:rounded-[26px] hover:brightness-97'

/** Where the picked tasks go. Each day says how full it would be. On the phone it covers the dock until you choose. */
const Destinations = ({ title, plans, without, adding, limit, today, parking, onPick, onCancel }: Props) => {
  const phone = usePhone()
  useBackLayer(phone, onCancel)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  return (
    <motion.div
      role="group"
      aria-label={title}
      initial={{ opacity: 0, y: phone ? 48 : 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-3.5 rounded-[30px] bg-surface-high p-3.5 phone:fixed phone:inset-x-2 phone:bottom-[calc(8px+env(safe-area-inset-bottom))] phone:z-40 phone:mt-0 phone:shadow-2xl"
    >
      <header className="flex items-center justify-between gap-2.5 pb-2 pl-2 font-bold">
        <span className="min-w-0 truncate">{title}</span>
        <button type="button" onClick={onCancel} className="min-h-11 shrink-0 rounded-[22px] px-3 text-text-muted">
          Cancel
        </button>
      </header>
      <div className="grid auto-cols-fr grid-flow-col gap-0.75">
        {plans
          .filter((p) => !without.includes(p.day))
          .map(({ day, size }) => {
            const after = size + adding
            const full = after > limit
            const name = day === today ? 'Today' : weekday(day)
            return (
              <button
                key={day}
                type="button"
                data-pick
                onClick={() => onPick(day)}
                aria-label={`${name}, goes from ${size} to ${after} tasks${full ? ', more than fits' : ''}`}
                className={cn(
                  CHOICE,
                  'min-h-15 first:rounded-tl-[22px] last:rounded-tr-[22px]',
                  !parking && 'first:rounded-bl-[22px] last:rounded-br-[22px]',
                )}
              >
                {day === today ? 'Today' : name.slice(0, 3)}
                <small
                  className={cn(
                    'block text-[12.5px] whitespace-nowrap',
                    full ? 'font-extrabold text-primary' : 'font-semibold text-text-muted',
                  )}
                >
                  {size} → {after}
                </small>
              </button>
            )
          })}
      </div>
      {parking && (
        <div className="mt-0.75 grid grid-cols-2 gap-0.75">
          <button type="button" data-pick onClick={() => onPick('someday')} className={cn(CHOICE, 'min-h-13 rounded-bl-[22px]')}>
            Someday
          </button>
          <button type="button" data-pick onClick={() => onPick('drop')} className={cn(CHOICE, 'min-h-13 rounded-br-[22px]')}>
            Drop it
          </button>
        </div>
      )}
    </motion.div>
  )
}

export default Destinations
