'use client'

import { motion } from 'motion/react'
import { useCallback, useRef, useState } from 'react'
import { Check } from '@/components/icons'
import { longDate, parts } from '@/domain/dates/dates'
import type { TaskRef } from '@/data/commands/tasks'
import { cn } from '@/lib/cn'
import { count, limitReason, weekday } from '../copy'
import type { CheckIn } from '../hooks/useCheckIn'
import type { Destination } from '../hooks/useDecide'
import { useTravel } from '../hooks/useTravel'
import { wave } from '../shapes'
import Destinations from './destinations'

type Props = { checkIn: CheckIn; onSend: (refs: TaskRef[], to: Destination) => void }

/** The tallest pile, so one very full day does not push everything else off the screen. */
const TALLEST = 264
const GAP = 4
/** Past this many the pile stops growing; the number under it still says how many. */
const MOST = 28
/** Room between the last task that fits and the first that does not, for the limit line. */
const STEP = 14
/** Under a pile: space, the number, the day, space. */
const FOOT = 10 + 26 + 20 + 12

const LimitLine = ({ bottom, limit }: { bottom: number; limit: number }) => {
  const svg = useRef<SVGSVGElement>(null)
  const path = useRef<SVGPathElement>(null)
  useTravel(svg, (seconds, still) =>
    path.current!.setAttribute('d', wave(2, svg.current!.clientWidth - 1, 6, 2.6, 22, still ? 0 : seconds * 3.2)),
  )
  return (
    <div className="pointer-events-none absolute inset-x-0" style={{ bottom }}>
      <span className="absolute right-0 bottom-3.5 rounded-[8px] bg-bg/80 px-1 text-[13.5px] font-bold">{limit} fit in a day</span>
      <svg ref={svg} aria-hidden className="block h-3 w-full overflow-visible fill-none stroke-text stroke-3" strokeLinecap="round">
        <path ref={path} />
      </svg>
    </div>
  )
}

/** The next seven days as piles of tasks under one limit. Tap a day, tap what can wait, send it somewhere. */
const Ahead = ({ checkIn, onSend }: Props) => {
  const { plans, over, today, week } = checkIn
  const limit = week.limit.count
  // Opens on a too-full day, else tomorrow, and stays there: fixing a day must not whisk it away.
  const [chosen, setChosen] = useState((over ?? plans[1]).day)
  const [picked, setPicked] = useState<string[]>([])
  const clear = useCallback(() => setPicked([]), [])

  const plan = plans.find((p) => p.day === chosen) ?? over ?? plans[1]
  const isToday = plan.day === today
  // Whatever left this day meanwhile, here or on another device, is no longer picked.
  const going = plan.open.filter((t) => picked.includes(t.id))
  const most = Math.min(MOST, Math.max(...plans.map((p) => p.size), limit + 1))
  const height = Math.min(18, Math.max(5, Math.floor(TALLEST / most) - GAP))
  const extra = plan.size - limit
  // As tall as it was at first: a chart that shrinks while you sort it would shove the page around.
  const [room] = useState(10 + most * (height + GAP) + STEP + FOOT)

  const choose = (day: string) => {
    setChosen(day)
    clear()
  }
  const toggle = (id: string, el: HTMLElement) => {
    setPicked((all) => (all.includes(id) ? all.filter((x) => x !== id) : [...all, id]))
    // On the phone the choices slide over the lower part: keep what was tapped in view.
    requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
  }
  const send = (to: Destination) => {
    clear()
    onSend(
      going.map((t) => t.ref),
      to,
    )
  }

  return (
    <section>
      <div className="px-1.5 pb-4.5">
        <h2 className="font-display text-[34px] leading-none font-extrabold tracking-[-0.025em] text-balance lg:text-[40px]">
          {over ? (
            <>
              <span className="inline-block">
                {weekday(over.day)} has {over.size}.
              </span>{' '}
              <span className="inline-block">A day holds about {limit}.</span>
            </>
          ) : (
            'Every coming day fits.'
          )}
        </h2>
        <p className="mt-2 max-w-[42ch] text-pretty text-text-muted">
          {over ? limitReason(week.limit) : `From tomorrow, no day has more than ${limit} tasks.`}
        </p>
      </div>

      {/* A layout root: when the page moves under it, the blocks stay with their day. */}
      <motion.div
        layoutRoot
        role="group"
        aria-label="Your next seven days"
        className="relative mt-1.5 grid grid-cols-7 items-end gap-0.75"
        style={{ minHeight: room }}
      >
        {plans.map(({ day, done, open, size }) => (
          <button
            key={day}
            type="button"
            aria-pressed={plan.day === day}
            aria-label={`${day === today ? 'Today' : longDate(day)}: ${count(size, 'task')}${done.length ? `, ${done.length} done` : ''}`}
            onClick={() => choose(day)}
            className="min-w-0 rounded-[20px] px-0.5 pt-2.5 pb-3 text-center transition-colors duration-160 hover:bg-surface aria-pressed:bg-surface-high lg:px-1"
          >
            <span className="flex flex-col-reverse" style={{ gap: GAP, minHeight: (limit + 1) * (height + GAP) + STEP }}>
              {[...done, ...open].slice(0, MOST).map((t, i) => (
                <motion.i
                  key={t.id}
                  layoutId={`pile-${t.id}`}
                  className={cn(
                    'block w-full shrink-0',
                    i < done.length
                      ? 'bg-done'
                      : plan.day === day && picked.includes(t.id)
                        ? 'bg-amber-container shadow-[inset_0_0_0_2px_var(--on-amber-container)]'
                        : i >= limit
                          ? 'bg-primary'
                          : 'bg-todo',
                  )}
                  style={{ height, borderRadius: Math.min(6, height / 2), marginBottom: i === limit ? STEP : 0 }}
                />
              ))}
            </span>
            <span
              className={cn(
                'mt-2.5 block h-6.5 font-display text-[26px] leading-none font-extrabold tabular-nums',
                size > limit && 'text-primary',
              )}
            >
              {size}
            </span>
            <span
              className={cn(
                'block h-5 text-[12.5px] leading-5 tracking-tight whitespace-nowrap max-[380px]:text-[11.5px] lg:text-[14px]',
                day === today ? 'font-extrabold' : 'font-semibold text-text-muted',
              )}
            >
              {day === today ? 'Today' : `${weekday(day).slice(0, 3)} ${parts(day).date}`}
            </span>
          </button>
        ))}
        <LimitLine limit={limit} bottom={FOOT + limit * (height + GAP)} />
      </motion.div>

      <p className="flex flex-wrap gap-x-4.5 gap-y-1.5 px-1.5 pt-3 text-[14px] text-text-muted">
        {(
          [
            ['bg-done', 'Done'],
            ['bg-todo', 'To do'],
            ['bg-primary', 'More than fits'],
          ] as const
        ).map(([colour, label]) => (
          <span key={label} className="flex items-center gap-2">
            <i className={cn('h-3 w-4.5 rounded-[4px]', colour)} />
            {label}
          </span>
        ))}
      </p>

      <div className="mt-7.5">
        <h3 className="px-1.5 font-display text-[23px] leading-tight font-extrabold tracking-tight">
          {isToday ? 'Today' : longDate(plan.day)}
        </h3>
        <p className="px-1.5 pt-1 pb-3 text-text-muted">
          {isToday && plan.size
            ? `${plan.done.length} done, ${plan.open.length} to go.${plan.open.length ? ' Tap one to move it.' : ''}`
            : !plan.open.length
              ? 'Nothing planned.'
              : extra > 0
                ? `Tap ${extra} that can wait.`
                : 'Tap one to move it.'}
        </p>
        <div className="grid grid-cols-2 gap-0.75 overflow-hidden rounded-[28px] lg:grid-cols-3">
          {plan.done.map((t) => (
            <div
              key={t.id}
              className="flex min-h-14.5 items-center gap-2 rounded-[6px] bg-surface px-3.5 py-2 leading-tight font-semibold text-text-muted"
            >
              <Check className="size-5 text-done" />
              <span className="line-clamp-3 min-w-0 wrap-anywhere">{t.text}</span>
            </div>
          ))}
          {plan.open.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={picked.includes(t.id)}
              onClick={(e) => toggle(t.id, e.currentTarget)}
              className="min-h-14.5 scroll-mb-72 rounded-[6px] bg-surface px-3.5 py-2 text-left leading-tight font-semibold transition-morph hover:brightness-97 aria-pressed:rounded-[29px] aria-pressed:bg-amber-container aria-pressed:text-on-amber-container max-lg:last:odd:col-span-2"
            >
              <span className="line-clamp-3 wrap-anywhere">{t.text}</span>
            </button>
          ))}
        </div>
        {going.length > 0 && (
          <Destinations
            title={`Move ${going.length === 1 ? `“${going[0].text}”` : count(going.length, 'task')} to`}
            plans={plans}
            without={[plan.day]}
            adding={going.length}
            limit={limit}
            today={today}
            parking
            onPick={send}
            onCancel={clear}
          />
        )}
      </div>
    </section>
  )
}

export default Ahead
