'use client'

import { quoteFor } from '@/domain/check-in/quotes'
import type { Day } from '@/domain/dates/dates'
import { weekday } from '../copy'
import type { CheckIn } from '../hooks/useCheckIn'

type Props = { checkIn: CheckIn; onOpen: (day: Day, add?: boolean) => void }

export const CTA =
  'mx-1.5 mt-5.5 min-h-13.5 rounded-[27px] bg-primary px-6.5 font-bold text-on-primary transition-morph active:rounded-[14px]'

/** After a strong week with nothing to fix: a way out, a good line, and a small dare for whoever wants more. */
const AllClear = ({ checkIn, onOpen }: Props) => {
  const { today, plans, week } = checkIn
  const [line, by] = quoteFor(today)
  const free = plans.slice(1).find((p) => p.size < week.limit.count)
  const room = free && week.limit.count - free.size
  return (
    <>
      <section>
        <h2 className="px-1.5 font-display text-[34px] leading-none font-extrabold tracking-[-0.025em] lg:text-[40px]">Nothing to fix.</h2>
        <p className="mt-2 max-w-[42ch] px-1.5 text-pretty text-text-muted">
          Nothing is stuck either. Keep your days about this size, and go enjoy your {weekday(today)}.
        </p>
        <button type="button" onClick={() => onOpen(today)} className={CTA}>
          Back to my days
        </button>
      </section>
      <section className="mx-1.5 max-w-[40ch] text-text-muted">
        <figure>
          <blockquote className="font-display text-[21px] leading-tight font-bold text-balance text-text">“{line}”</blockquote>
          <figcaption className="mt-1.5 text-[14px]">{by}</figcaption>
        </figure>
        {free && (
          <p className="mt-5 text-pretty">
            Still got some fuel? {weekday(free.day)} has space for {room === 1 ? 'one more' : `${room} more`}.
            <br />
            <button
              type="button"
              onClick={() => onOpen(free.day, true)}
              className="min-h-11 font-bold text-text underline underline-offset-4"
            >
              Add one to {weekday(free.day)}
            </button>
          </p>
        )}
      </section>
    </>
  )
}

export default AllClear
