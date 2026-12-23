'use client'

import CountUp from '@/components/react-bits/count-up'
import type { DayTally } from '@/domain/check-in/check-in'
import { cn } from '@/lib/cn'
import { smallPrint, verdict, weekday } from '../copy'
import type { CheckIn, Mood } from '../hooks/useCheckIn'
import { cookie } from '../shapes'
import WaveBar from './wave-bar'

const MOODS: Record<Mood, string> = {
  first: 'bg-amber-container text-on-amber-container',
  bad: 'bg-alarm text-on-alarm',
  steady: 'bg-secondary-container text-on-secondary-container',
  good: 'bg-good text-on-good',
}
/** The badge is the panel's colours the other way round. */
const BADGE = { shape: 'fill-on-good', text: 'text-good' }
/** More would not fit in a cell; the numbers under it say the rest. */
const MOST_DOTS = 12

const Cell = ({ day, picked, done }: DayTally) => (
  <div className="flex min-w-0 flex-col items-center justify-end gap-2 rounded-[6px] bg-current/12 px-1 pt-3.5 pb-3 text-center text-[14px] leading-tight first:rounded-l-[24px] last:rounded-r-[24px]">
    <div className="flex w-full max-w-13 flex-wrap-reverse content-start justify-center gap-1 lg:max-w-18.5" aria-hidden>
      {Array.from({ length: Math.min(picked, MOST_DOTS) }, (_, i) => (
        <i
          key={i}
          className={cn(
            'size-3.5 lg:size-4.5',
            i < done ? 'rounded-[5px] bg-current' : 'rounded-[9px] opacity-65 shadow-[inset_0_0_0_2px_currentColor]',
          )}
        />
      ))}
    </div>
    <div>
      <b className="block font-bold">{weekday(day).slice(0, 3)}</b>
      <span className="text-[13px] whitespace-nowrap">{picked ? `${done} of ${picked}` : 'free'}</span>
    </div>
  </div>
)

/** The answer to "how is my week going?", in the colour of the answer. */
const VerdictPanel = ({ checkIn }: { checkIn: CheckIn }) => {
  const { week, mood, sorted, today, plans } = checkIn
  const { top, title, text } = verdict(week, sorted, today)
  const more = week.verdict === 'strong' && week.last.picked ? week.done - week.last.done : 0
  const now = { done: plans[0].done.length, size: plans[0].size }
  const fine = smallPrint(week, now)
  const counted = mood !== 'first' && week.picked > 0

  return (
    <section
      aria-label="Your week"
      className={cn(
        'flex shrink-0 flex-col justify-between gap-7 rounded-[40px] px-5.5 pt-[calc(34px+env(safe-area-inset-top))] pb-7 transition-colors duration-260 ease-out lg:h-full lg:overflow-y-auto lg:px-[clamp(28px,3.4vw,56px)] lg:pt-9 lg:pb-8 phone:rounded-t-none',
        MOODS[mood],
      )}
    >
      <div>
        <p className="mb-3.5 text-[15px] font-bold opacity-85 lg:text-[16px]">{top}</p>
        <h1 className="font-display text-[clamp(48px,15.2vw,66px)] leading-[0.93] font-extrabold tracking-[-0.03em] text-balance lg:text-[clamp(52px,min(6.6vw,10.5vh),108px)]">
          {title}
        </h1>
        <p className="mt-4 max-w-[27ch] text-[20px] leading-[1.35] font-semibold text-pretty lg:mt-5 lg:max-w-[34ch] lg:text-[clamp(19px,2.5vh,23px)]">
          {text}
        </p>
        {mood === 'first' && (
          <p className="mt-4 max-w-[42ch] text-[15px] text-pretty">Just add tasks and tick them off. There’s nothing to set up.</p>
        )}
      </div>

      {counted && (
        <div className="relative">
          {more > 0 && (
            <div
              className={cn(
                'absolute right-[-6px] bottom-[calc(100%-54px)] grid size-28 animate-pop place-items-center text-center text-[12.5px] leading-[1.15] font-bold lg:right-0 lg:size-44 lg:text-[16px]',
                BADGE.text,
              )}
            >
              <svg viewBox="0 0 200 200" aria-hidden className={cn('absolute inset-0 animate-turn', BADGE.shape)}>
                <path d={cookie(12, 6)} />
              </svg>
              <span className="relative">
                <b className="block font-display text-[40px] leading-none font-extrabold tracking-[-0.03em] lg:text-[60px]">+{more}</b>
                on last week
              </span>
            </div>
          )}
          <p className="flex items-baseline gap-2 font-bold">
            <CountUp
              to={week.done}
              className="font-display text-[52px] leading-none font-extrabold tracking-[-0.025em] tabular-nums lg:text-[clamp(52px,8vh,76px)]"
            />
            done, out of {week.picked} picked
          </p>
          <WaveBar value={week.done / week.picked} label={`${week.done} of ${week.picked} done`} className="mt-2.5" />
          <div className="mt-5.5 grid auto-cols-fr grid-flow-col gap-1">
            {week.days.map((d) => (
              <Cell key={d.day} {...d} />
            ))}
          </div>
          {week.verdict !== 'strong' && fine && <p className="mt-4.5 max-w-[60ch] text-[15px] text-pretty">{fine}</p>}
        </div>
      )}
    </section>
  )
}

export default VerdictPanel
