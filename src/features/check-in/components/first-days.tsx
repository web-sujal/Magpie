'use client'

import type { Day } from '@/domain/dates/dates'
import type { CheckIn } from '../hooks/useCheckIn'
import { CTA } from './all-clear'
import WaveBar from './wave-bar'

const LATER = [
  { number: 3, unit: 'moves', title: 'Tasks you keep moving', text: 'Do it, park it, or drop it.' },
  { number: 8, unit: 'weeks', title: 'What a day can hold', text: 'So you can stop overfilling the hard ones.' },
]

/** What Check-in will be able to say, and when. */
const FirstDays = ({ checkIn, onOpen }: { checkIn: CheckIn; onOpen: (day: Day) => void }) => {
  const { dayNumber } = checkIn.week
  return (
    <section>
      <h2 className="px-1.5 pb-4.5 font-display text-[34px] leading-none font-extrabold tracking-[-0.025em] text-balance lg:text-[40px]">
        Here’s what turns up, and when.
      </h2>
      <div className="grid gap-0.75">
        <div className="rounded-t-[32px] rounded-b-[6px] bg-secondary-container px-5.5 py-6 text-on-secondary-container">
          <b className="font-display text-[27px] leading-tight font-extrabold tracking-tight">A straight answer</b>
          <p className="mt-1">Going well, or too much on your plate, with what you picked and finished.</p>
          <WaveBar value={dayNumber / 7} label={`Day ${dayNumber} of 7`} className="mt-5" />
          <p className="mt-1.5 text-[15px] font-bold">Day {dayNumber} of 7</p>
        </div>
        {LATER.map(({ number, unit, title, text }) => (
          <div
            key={unit}
            className="grid grid-cols-[74px_1fr] items-center gap-4 rounded-[6px] bg-surface px-5 py-4.5 last:rounded-b-[32px]"
          >
            <span className="font-display text-[44px] leading-none font-extrabold">
              {number}
              <small className="block font-sans text-[14px] leading-tight font-semibold text-text-muted">{unit}</small>
            </span>
            <div>
              <b className="block text-[18px] font-bold">{title}</b>
              <p className="text-[15.5px] text-text-muted">{text}</p>
            </div>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => onOpen(checkIn.today)} className={CTA}>
        Plan today
      </button>
    </section>
  )
}

export default FirstDays
