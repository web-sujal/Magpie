'use client'

import { useRef } from 'react'
import { motion, useTransform } from 'motion/react'
import { useScrub } from '../hooks/useScrub'
import Field, { Heading } from './field'

const EXTRAS = [
  ['Repeats', 'Every weekday, every 6 weeks, every month until March. Say it and it’s set.'],
  ['Notes, steps and links', 'Inside every task, out of sight until you open it.'],
  ['Undo', 'Ctrl Z takes back anything: a tick, a move, a whole list.'],
  ['Share to Magpie', 'On Android, send a link or some text from any app straight to a list.'],
  ['Your data', 'Download everything whenever you like, and put it back just as easily.'],
]

const Extra = ({ name, text }: { name: string; text: string }) => {
  const row = useRef<HTMLDivElement>(null)
  const p = useScrub(row, ['start 0.98', 'start 0.6'])
  const x = useTransform(p, [0, 1], ['14%', '0%'])
  const opacity = useTransform(p, [0, 1], [0.25, 1])
  return (
    <div ref={row} className="border-t-2 border-on-amber-container/15 py-6 lg:py-8">
      <motion.div style={{ x, opacity }} className="grid items-baseline gap-x-12 gap-y-2 lg:grid-cols-[1.2fr_1fr]">
        <dt className="font-display text-[clamp(30px,4.2vw,56px)] leading-none font-extrabold tracking-[-0.025em]">{name}</dt>
        <dd className="max-w-[40ch] text-[17px] leading-snug font-medium lg:text-[19px]">{text}</dd>
      </motion.div>
    </div>
  )
}

const Extras = () => (
  <Field className="overflow-x-clip bg-amber-container text-on-amber-container">
    <Heading>Small things, done properly.</Heading>
    <dl className="mt-12 lg:mt-20">
      {EXTRAS.map(([name, text]) => (
        <Extra key={name} name={name} text={text} />
      ))}
    </dl>
  </Field>
)

export default Extras
