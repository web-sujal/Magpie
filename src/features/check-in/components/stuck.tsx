'use client'

import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useState } from 'react'
import { shortDate } from '@/domain/dates/dates'
import { cn } from '@/lib/cn'
import { feedback } from '@/lib/feedback'
import { count, weekday } from '../copy'
import type { CheckIn } from '../hooks/useCheckIn'
import type { Destination } from '../hooks/useDecide'
import { cookie } from '../shapes'
import Destinations from './destinations'

type Props = { checkIn: CheckIn; onSend: (ids: string[], to: Destination) => void }

/** Each answer sends the card its own way. */
type Way = Destination | 'next'
const leave = (way: Way, today: string) => {
  if (way === 'drop') return { y: 90, scale: 0.86, rotate: 5, opacity: 0 }
  if (way === 'someday') return { x: '-70%', rotate: -8, opacity: 0 }
  if (way === today) return { y: -44, scale: 0.94, opacity: 0 }
  return { x: '70%', rotate: 7, opacity: 0 }
}

const NUMBERS = ['', 'One task keeps', 'Two tasks keep', 'Three tasks keep', 'Four tasks keep', 'Five tasks keep']
const ANSWER = 'min-h-14.5 rounded-[8px] px-2.5 font-bold transition-morph active:rounded-[29px] hover:brightness-97'
const PLAIN = 'bg-bg text-text'

/** Tasks that keep moving, one at a time: do it, move it on purpose, park it, or let it go. */
const Stuck = ({ checkIn, onSend }: Props) => {
  const { stuck, today, plans, week, decided } = checkIn
  const [later, setLater] = useState<string[]>([])
  const [choosing, setChoosing] = useState(false)
  const [way, setWay] = useState<Way>('next')
  const close = useCallback(() => setChoosing(false), [])

  if (!stuck.length)
    return (
      <section className="rounded-[32px] bg-good-container px-6 py-5.5 text-on-good-container">
        <h2 className="font-display text-[28px] leading-none font-extrabold tracking-tight">Nothing is stuck.</h2>
        <p className="mt-2 font-semibold text-pretty">
          {decided ? 'Every one of them has somewhere to be now.' : 'No task has been moved three times or more.'}
        </p>
      </section>
    )

  // "Not now" sends a card to the back, in the order they were sent there.
  const queue = [...stuck].sort((a, b) => later.lastIndexOf(a.id) - later.lastIndexOf(b.id))
  const task = queue[0]
  const missed = task.missed_on!
  const here = task.scheduled_on!
  const onToday = here === today

  const answer = (to: Destination) => {
    setWay(to)
    setChoosing(false)
    onSend([task.id], to)
  }
  const skip = () => {
    feedback('nav')
    setWay('next')
    setLater((l) => [...l, task.id])
  }

  return (
    <section>
      <div className="px-1.5 pb-4.5">
        <h2 className="font-display text-[34px] leading-none font-extrabold tracking-[-0.025em] text-balance lg:text-[40px]">
          {NUMBERS[stuck.length] ?? `${stuck.length} tasks keep`} moving
        </h2>
        <p className="mt-2 text-text-muted">Do it, park it, or admit it doesn’t matter.</p>
      </div>

      <div className={cn('relative isolate', stuck.length > 1 && 'pb-4.5')}>
        <AnimatePresence mode="popLayout" initial={false} custom={way}>
          <motion.article
            key={task.id}
            custom={way}
            variants={{ gone: (to: Way) => leave(to, today) }}
            initial={{ scale: 0.95, y: 10, opacity: 0.4 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit="gone"
            className="relative z-1 flex min-h-82 flex-col justify-end overflow-hidden rounded-[36px] bg-primary-container px-5 pt-38 pb-4.5 text-on-primary-container lg:px-6.5 lg:pb-6"
          >
            <div aria-hidden className="absolute -top-5.5 -right-5.5 grid size-43 place-items-center text-on-primary lg:size-55">
              <svg viewBox="0 0 200 200" className="absolute inset-0 animate-turn fill-primary">
                <path d={cookie(Math.min(4 + missed.length * 2, 26), Math.min(4 + missed.length, 11))} />
              </svg>
              <span className="relative font-display text-[72px] leading-none font-extrabold tracking-tight lg:text-[92px]">
                {missed.length}
                <small className="text-[36px]">×</small>
              </span>
            </div>
            <h3 className="line-clamp-4 max-w-[9.5em] font-display text-[36px] leading-none font-extrabold tracking-[-0.025em] text-balance wrap-anywhere lg:text-[46px]">
              {task.text}
            </h3>
            <p className="mt-2 mb-5 font-semibold">
              Moved {count(missed.length, 'time')} since {shortDate(missed[0])}. {onToday ? 'It’s on today.' : `Now on ${weekday(here)}.`}
            </p>
            <div className="grid grid-cols-2 gap-0.75 lg:grid-cols-[1.25fr_1.1fr_1fr_1fr]">
              <button
                type="button"
                onClick={() => answer(today)}
                className={cn(ANSWER, 'rounded-tl-[29px] bg-primary text-on-primary lg:rounded-bl-[29px]')}
              >
                {onToday ? 'Keep it today' : 'Do it today'}
              </button>
              <button
                type="button"
                aria-expanded={choosing}
                onClick={() => setChoosing(!choosing)}
                className={cn(
                  ANSWER,
                  'rounded-tr-[29px] lg:rounded-tr-[8px]',
                  choosing ? 'rounded-[29px]! bg-amber-container text-on-amber-container' : PLAIN,
                )}
              >
                Another day
              </button>
              <button
                type="button"
                onClick={() => answer('someday')}
                className={cn(ANSWER, PLAIN, 'rounded-bl-[29px] lg:rounded-bl-[8px]')}
              >
                Someday
              </button>
              <button type="button" onClick={() => answer('drop')} className={cn(ANSWER, PLAIN, 'rounded-br-[29px] lg:rounded-tr-[29px]')}>
                Drop it
              </button>
            </div>
          </motion.article>
        </AnimatePresence>
        {stuck.length > 1 && <div aria-hidden className="absolute inset-x-3.5 bottom-2 h-20 rounded-b-[32px] bg-amber-container" />}
        {stuck.length > 2 && (
          <div aria-hidden className="absolute inset-x-7 -bottom-0.5 -z-1 h-20 rounded-b-[32px] bg-secondary-container" />
        )}
      </div>

      {choosing ? (
        <Destinations
          title={`Move “${task.text}” to`}
          plans={plans}
          without={[here, today]}
          adding={1}
          limit={week.limit.count}
          today={today}
          onPick={answer}
          onCancel={close}
        />
      ) : (
        stuck.length > 1 && (
          <button type="button" onClick={skip} className="mx-auto mt-3.5 block min-h-11 rounded-[22px] px-4 font-bold text-text-muted">
            Not now, show the next one
          </button>
        )
      )}
    </section>
  )
}

export default Stuck
