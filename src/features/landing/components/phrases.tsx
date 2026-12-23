'use client'

import { useRef } from 'react'
import { motion, useTransform, type MotionValue } from 'motion/react'
import { parseQuickAdd } from '@/domain/tasks/quick-add'
import { useScrub } from '../hooks/useScrub'
import { PHRASES } from '../phrases'

/** Any day will do: only the understood words are drawn. */
const DAY = '2026-12-16'
const STATEMENT =
  'Some days go to plan. Some days the plan goes out of the window. Magpie is made for both: it remembers what you said, keeps it where you’ll find it, and never makes you feel behind.'

const Phrase = ({ text }: { text: string }) => {
  const marks = [...(parseQuickAdd(text, { today: DAY, day: DAY, now: '10:00' })?.marks ?? [])].sort((a, b) => a.start - b.start)
  return (
    <span className="shrink-0 rounded-[24px] bg-surface-low px-6 py-3.5 lg:rounded-[32px] lg:px-9 lg:py-5">
      {marks.map((m, i) => (
        <span key={m.start}>
          {text.slice(marks[i - 1]?.end ?? 0, m.start)}
          <mark className="rounded-[10px] bg-tertiary-container px-1.5 text-on-tertiary-container">{text.slice(m.start, m.end)}</mark>
        </span>
      ))}
      {text.slice(marks.at(-1)?.end ?? 0)}
    </span>
  )
}

const Word = ({ children, progress, from, to }: { children: string; progress: MotionValue<number>; from: number; to: number }) => {
  const opacity = useTransform(progress, [from, to], [0.16, 1])
  return <motion.span style={{ opacity }}>{children} </motion.span>
}

/** Things people say, sliding past each other with the scroll; then what it is all for, lit up word by word. */
const Phrases = () => {
  const rows = useRef<HTMLDivElement>(null)
  const words = useRef<HTMLParagraphElement>(null)
  const slide = useScrub(rows, ['start end', 'end start'], 0)
  const left = useTransform(slide, [0, 1], ['2%', '-42%'])
  const right = useTransform(slide, [0, 1], ['-44%', '0%'])
  const read = useScrub(words, ['start 0.85', 'end 0.45'])
  const all = STATEMENT.split(' ')

  return (
    <section className="relative -mt-10 overflow-x-clip rounded-t-[40px] bg-bg pt-20 pb-34 text-text lg:-mt-14 lg:rounded-t-[56px] lg:pt-28 lg:pb-52">
      <div
        ref={rows}
        className="grid gap-3 font-display text-[26px] leading-tight font-bold tracking-[-0.02em] whitespace-nowrap lg:gap-4 lg:text-[44px]"
      >
        {PHRASES.map((row, i) => (
          <motion.div key={row[0]} style={{ x: i ? right : left }} className="flex w-max gap-3 lg:gap-4">
            {row.map((text) => (
              <Phrase key={text} text={text} />
            ))}
          </motion.div>
        ))}
      </div>
      <p
        ref={words}
        className="mx-auto mt-24 max-w-[1080px] px-5 font-display text-[clamp(31px,4.6vw,60px)] leading-[1.08] font-extrabold tracking-[-0.025em] text-pretty sm:px-10 lg:mt-40"
      >
        {all.map((word, i) => (
          <Word key={i} progress={read} from={i / (all.length + 3)} to={(i + 3) / (all.length + 3)}>
            {word}
          </Word>
        ))}
      </p>
    </section>
  )
}

export default Phrases
