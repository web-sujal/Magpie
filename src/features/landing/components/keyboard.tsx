'use client'

import { useRef, useState } from 'react'
import { motion, useMotionValueEvent, useTransform } from 'motion/react'
import { useMedia } from '@/features/shell/hooks/useMedia'
import { cn } from '@/lib/cn'
import { useScrub } from '../hooks/useScrub'
import { FRAMES, ROWS, type Cap } from '../keyboard'
import { Heading } from './field'
import KeyboardBoard from './keyboard-board'

const Key = ({ cap, does, wide = 2, pressed }: Cap & { pressed: boolean }) => (
  <span
    style={{ gridColumn: `span ${wide}` }}
    className={cn(
      'flex h-9 min-w-0 flex-col items-center justify-center rounded-[8px] leading-none transition-[transform,background-color,color,box-shadow,border-radius] duration-150 ease-out sm:h-[clamp(40px,6.6vh,58px)] sm:rounded-[12px]',
      pressed
        ? 'translate-y-[3px] rounded-[14px] bg-primary text-on-primary sm:rounded-[20px]'
        : does
          ? 'bg-bg text-text shadow-[0_3px_0_var(--today-line)]'
          : 'bg-bg/40 text-text-muted/60',
    )}
  >
    <span className={cn('font-bold', wide > 2 ? 'text-[11px] sm:text-[14px]' : 'text-[13px] sm:text-[17px]')}>{cap}</span>
    {does && <span className="mt-1 hidden max-w-full truncate px-1 text-[11.5px] font-semibold opacity-80 lg:block">{does}</span>}
  </span>
)

/** The keyboard plays itself: each stretch of scroll presses a key, and the planner answers. */
const Keyboard = () => {
  const track = useRef<HTMLElement>(null)
  const small = useMedia('(max-width: 639px)')
  const p = useScrub(track, ['start start', 'end end'])
  const [at, setAt] = useState(0)
  useMotionValueEvent(p, 'change', (v) => setAt(Math.min(FRAMES.length - 1, Math.floor(v * FRAMES.length))))
  const frame = FRAMES[at]

  // It lies back and then faces you.
  const near = useScrub(track, ['start end', 'start start'])
  const tilt = useTransform(near, (v) => `perspective(1200px) rotateX(${(1 - v) * 55}deg)`)

  return (
    <section
      ref={track}
      className="relative -mt-10 rounded-t-[40px] bg-today text-text motion-safe:h-[480vh] lg:-mt-14 lg:rounded-t-[56px]"
    >
      <div className="sticky top-0 flex min-h-svh items-center px-5 pt-8 pb-14 sm:px-10 lg:pb-16">
        <div className="mx-auto w-full max-w-[1240px]">
          <div className="grid items-center gap-5 lg:grid-cols-[1fr_1.7fr] lg:gap-12">
            <div>
              <Heading className="max-sm:text-[36px]! lg:text-[clamp(44px,4.8vw,68px)]!">Never reach for the mouse.</Heading>
              <p className="sr-only">
                On a laptop everything in Magpie has a key:{' '}
                {ROWS.flat()
                  .filter((c) => c.does)
                  .map((c) => `${c.cap}, ${c.does}`)
                  .join('; ')}
                .
              </p>
              <div key={at} aria-hidden className="mt-4 flex min-h-12 animate-rise items-center gap-3 lg:mt-7">
                {frame.keys.map((key) => (
                  <kbd
                    key={key}
                    className="grid h-12 min-w-12 shrink-0 place-items-center rounded-[16px] bg-primary px-3.5 font-display text-[22px] font-extrabold text-on-primary"
                  >
                    {key}
                  </kbd>
                ))}
                <span className="text-[18px] leading-tight font-bold lg:text-[21px]">{frame.says}</span>
              </div>
            </div>
            <div aria-hidden>
              <KeyboardBoard frame={frame} columns={small ? 2 : 3} />
            </div>
          </div>

          <motion.div aria-hidden style={{ transform: tilt }} className="mt-5 grid origin-bottom gap-1 sm:gap-1.5 lg:mt-8">
            {ROWS.map((row, i) => (
              <div key={i} className="grid grid-cols-24 gap-1 sm:gap-1.5">
                {row.map((cap) => (
                  <Key key={cap.id} {...cap} pressed={frame.keys.includes(cap.id)} />
                ))}
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  )
}

export default Keyboard
