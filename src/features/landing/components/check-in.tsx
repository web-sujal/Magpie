'use client'

import { useState } from 'react'
import CountUp from '@/components/react-bits/count-up'
import JellyRadio from '@/components/react-bits/jelly-radio'
import WaveBar from '@/features/check-in/components/wave-bar'
import { cn } from '@/lib/cn'
import Field, { Heading, Lead } from './field'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu']

/** The page's own words and colours (features/check-in), for three sample weeks. `days`: done, picked. */
const WEEKS = [
  {
    value: 'heavy',
    label: 'Heavy',
    look: 'bg-alarm text-on-alarm',
    title: 'Too much on your plate.',
    text: 'You’re picking more than your days can take.',
    days: [
      [3, 8],
      [4, 6],
      [4, 7],
      [3, 5],
    ],
  },
  {
    value: 'steady',
    label: 'Steady',
    look: 'bg-secondary-container text-on-secondary-container',
    title: 'A steady week.',
    text: 'You’re finishing most of what you pick.',
    days: [
      [4, 5],
      [4, 5],
      [3, 4],
      [4, 5],
    ],
  },
  {
    value: 'strong',
    label: 'Strong',
    look: 'bg-good text-on-good',
    title: 'You really showed up.',
    text: 'Nearly everything you picked got done. That took work.',
    days: [
      [5, 5],
      [5, 6],
      [5, 5],
      [4, 4],
    ],
  },
]

const CheckIn = () => {
  const [value, setValue] = useState('strong')
  const week = WEEKS.find((w) => w.value === value)!
  const done = week.days.reduce((sum, [d]) => sum + d, 0)
  const picked = week.days.reduce((sum, [, p]) => sum + p, 0)

  return (
    <Field className="bg-bg text-text">
      <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
        <div>
          <Heading>An honest look at your week.</Heading>
          <Lead className="mt-6 text-text-muted">
            Check-in tells you how it’s really going, kindly. If a day holds too much, it helps you move things. It stays on its own page,
            so you only see it when you ask.
          </Lead>
          <JellyRadio
            label="Show a sample week"
            value={value}
            onChange={setValue}
            swell={0.12}
            items={WEEKS.map((w) => ({
              value: w.value,
              label: w.label,
              className: 'bg-surface-high text-text rounded-[24px]',
              activeClassName: 'bg-primary text-on-primary rounded-[24px]',
            }))}
            chipClassName="h-12 px-5.5 text-[16px]"
            className="mt-6 -ml-4"
          />
        </div>

        <div
          className={cn(
            'flex min-h-[540px] flex-col justify-between gap-8 rounded-[40px] px-6 pt-9 pb-7 transition-colors duration-260 ease-out lg:px-11 lg:pt-11 lg:pb-10',
            week.look,
          )}
        >
          <div aria-live="polite">
            <p className="font-display text-[clamp(46px,6vw,80px)] leading-[0.93] font-extrabold tracking-[-0.03em] text-balance">
              {week.title}
            </p>
            <p className="mt-4 max-w-[30ch] text-[19px] leading-[1.35] font-semibold">{week.text}</p>
          </div>
          <div>
            <p className="flex items-baseline gap-2 font-bold">
              <CountUp
                key={value}
                to={done}
                className="font-display text-[56px] leading-none font-extrabold tracking-[-0.025em] tabular-nums"
              />
              done, out of {picked} picked
            </p>
            <WaveBar value={done / picked} label={`${done} of ${picked} done`} className="mt-2.5" />
            <div className="mt-5.5 grid grid-cols-4 gap-1">
              {week.days.map(([d, p], day) => (
                <div
                  key={DAYS[day]}
                  className="flex flex-col items-center justify-end gap-2 rounded-[6px] bg-current/12 px-1 pt-3.5 pb-3 text-[14px] leading-tight first:rounded-l-[24px] last:rounded-r-[24px]"
                >
                  <div aria-hidden className="flex min-h-12 max-w-17 flex-wrap-reverse content-start justify-center gap-1">
                    {Array.from({ length: p }, (_, i) => (
                      <i
                        key={i}
                        className={cn(
                          'size-3.5',
                          i < d ? 'rounded-[4px] bg-current' : 'rounded-[7px] opacity-65 shadow-[inset_0_0_0_2px_currentColor]',
                        )}
                      />
                    ))}
                  </div>
                  <b>{DAYS[day]}</b>
                  <span className="text-[13px]">
                    {d} of {p}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Field>
  )
}

export default CheckIn
