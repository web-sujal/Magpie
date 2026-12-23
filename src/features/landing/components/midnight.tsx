'use client'

import { useRef, useState } from 'react'
import { motion, useMotionValueEvent, useTransform, type MotionValue } from 'motion/react'
import { Check } from '@/components/icons'
import { cookie } from '@/features/check-in/shapes'
import { useMedia } from '@/features/shell/hooks/useMedia'
import { cn } from '@/lib/cn'
import { useScrub } from '../hooks/useScrub'
import DayHead from './day-head'
import { Heading, Lead } from './field'

const LEFT = ['Reply to Arjun', 'Book train tickets', 'Fix the squeaky door']
const DONE = ['Groceries', 'Water the plants']
/** px. Fixed, so the way from one day to the next is known without measuring. */
const ROW = 42
const GAP = 12
const PAD = 10
const PHONE_COLUMN = 206

const ROW_CLASS = 'flex h-10.5 items-center gap-2.75 rounded-row px-2.25 text-[15px] font-medium whitespace-nowrap'
const Box = () => <span className="size-6 shrink-0 rounded-[8px] border-2 border-outline" />

/** One unfinished task on its way from Tuesday to Wednesday, under everything already there. */
const Traveller = ({ text, order, p, stacked }: { text: string; order: number; p: MotionValue<number>; stacked: boolean }) => {
  const span = [0.42 + order * 0.07, 0.68 + order * 0.07]
  const go = useTransform(p, span, [0, 1], { ease: (t) => t * t * (3 - 2 * t) })
  const transform = useTransform(() => {
    const t = go.get()
    const lift = Math.sin(t * Math.PI)
    const down = t * (ROW + (stacked ? PHONE_COLUMN + GAP : 0)) - lift * 26
    return `translate(calc(${stacked ? 0 : t} * (100% + ${GAP + 2 * PAD}px)), ${down}px) rotate(${lift * -4}deg)`
  })
  const label = useTransform(p, [span[1] - 0.02, span[1] + 0.06], [0, 1])
  return (
    <motion.li style={{ transform }} className={cn(ROW_CLASS, 'relative z-10', order > 1 && 'max-sm:hidden')}>
      <Box />
      {text}
      <motion.span style={{ opacity: label }} className="ml-auto text-[12px] font-semibold text-text-muted">
        from Tue
      </motion.span>
    </motion.li>
  )
}

/** Midnight, turned by the scroll: the moon goes down, the sun comes up, and what was left comes along. */
const Midnight = () => {
  const track = useRef<HTMLElement>(null)
  const stacked = useMedia('(max-width: 639px)')
  const p = useScrub(track, ['start start', 'end end'])
  const [minute, setMinute] = useState(57)
  useMotionValueEvent(p, 'change', (v) => setMinute(Math.min(60, 57 + Math.floor(v / 0.14))))
  const morning = minute === 60

  // Behind the days: down as the moon, up as the sun.
  const sky = useTransform(p, [0, 0.38, 0.44, 0.75], ['0%', '105%', '105%', '0%'])
  const close = useTransform(p, [0.42, 0.7], [0, -(stacked ? 2 : LEFT.length) * ROW])
  const column = 'relative h-51.5 rounded-column px-2.5 pt-4 transition-colors duration-500 sm:h-76'

  return (
    <section
      ref={track}
      className={cn(
        'relative -mt-10 rounded-t-[40px] transition-colors duration-700 ease-out motion-safe:h-[290vh] lg:-mt-14 lg:rounded-t-[56px]',
        morning ? 'bg-amber-container text-on-amber-container' : 'bg-[#0f1d2e] text-[#d9e3f2]',
      )}
    >
      <div className="sticky top-0 flex min-h-svh items-center px-5 pt-8 pb-14 sm:px-10">
        <div className="mx-auto grid w-full max-w-[1240px] items-center gap-4 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
          <div>
            <Heading className="max-sm:text-[36px]!">Didn’t get to it? It comes with you.</Heading>
            <Lead className="mt-4 max-sm:text-[16px] lg:mt-6">
              At midnight, whatever’s left moves to the new day by itself.
              <span className="max-sm:hidden">
                {' '}
                Nothing turns red and nobody counts. Away for a week? Magpie says it’s good to see you, and asks if you’d like to start
                fresh.
              </span>
            </Lead>
          </div>

          <div className="relative grid gap-3 pt-11 text-text sm:grid-cols-2 sm:pt-32 lg:pt-28">
            <div
              aria-hidden
              className={cn(
                'absolute inset-x-0 top-0 h-16 overflow-hidden transition-colors duration-500 sm:h-40',
                morning ? 'text-amber-container' : 'text-[#0f1d2e]',
              )}
            >
              <motion.div style={{ y: sky }} className="absolute top-0 right-3 grid size-26 place-items-center sm:size-44">
                <svg
                  viewBox="0 0 200 200"
                  className={cn('absolute inset-0', morning ? 'animate-turn fill-on-amber-container' : 'fill-[#d9e3f2]')}
                >
                  <path d={cookie(12, morning ? 7 : 0)} />
                </svg>
                <span className="relative pb-13 font-display text-[21px] font-extrabold tracking-[-0.03em] tabular-nums sm:pb-10 sm:text-[38px]">
                  {morning ? '12:00' : `11:${minute}`}
                </span>
              </motion.div>
            </div>

            <div className={cn(column, 'z-10', morning ? 'bg-surface-low' : 'on-today bg-today')}>
              <DayHead date={15} name="Tuesday" sub={morning ? 'Yesterday' : 'Today'} today={!morning} />
              <ul>
                {LEFT.map((text, i) => (
                  <Traveller key={text} text={text} order={i} p={p} stacked={stacked} />
                ))}
                {DONE.map((text, i) => (
                  <motion.li key={text} style={{ y: close }} className={cn(ROW_CLASS, 'text-text-muted', i > 0 && 'max-sm:hidden')}>
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-on-primary">
                      <Check className="size-4" />
                    </span>
                    <s>{text}</s>
                  </motion.li>
                ))}
              </ul>
            </div>

            <div className={cn(column, morning ? 'on-today bg-today' : 'bg-surface-low')}>
              <DayHead date={16} name="Wednesday" sub={morning ? 'Today' : 'Tomorrow'} today={morning} />
              <ul>
                <li className={ROW_CLASS}>
                  <Box />
                  Call mum
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Midnight
