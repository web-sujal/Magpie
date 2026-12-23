'use client'

import Image from 'next/image'
import { useRef } from 'react'
import { motion, useTransform, type MotionValue } from 'motion/react'
import { taskWords } from '@/domain/reminders/words'
import { cn } from '@/lib/cn'
import { useScrub } from '../hooks/useScrub'

const REMINDER = taskWords('Call mum', '17:00', false)
const SCREEN = 'w-full rounded-[14px] sm:rounded-[22px] lg:rounded-[28px]'

/** The laptop opens up flat, and evening falls across it: the dark theme slides over the light one. */
export const LaptopShot = () => {
  const stage = useRef<HTMLDivElement>(null)
  const opening = useScrub(stage, ['start end', 'end 1.05'])
  const evening = useScrub(stage, ['center 0.62', 'center 0.3'], 0)
  const lid = useTransform(opening, (v) => `perspective(1400px) rotateX(${(1 - v) * 42}deg) scale(${0.86 + v * 0.14})`)
  const clip = useTransform(evening, (v) => `inset(0 0 0 ${100 - v * 100}%)`)
  const size = { width: 2000, height: 1250, sizes: '(max-width: 1240px) 100vw, 1240px' }

  return (
    <motion.div ref={stage} style={{ transform: lid }} className="relative mt-12 origin-bottom lg:mt-16">
      <Image
        {...size}
        src="/landing/laptop.webp"
        alt="Magpie on a laptop: five days side by side, with the Someday lists below"
        className={cn(SCREEN, 'shadow-[0_40px_80px_-30px_rgb(13_47_28/0.55)]')}
      />
      <motion.div style={{ clipPath: clip }} className="absolute inset-0">
        <Image {...size} src="/landing/laptop-dark.webp" alt="The same days in the dark theme" className={SCREEN} />
      </motion.div>
    </motion.div>
  )
}

const PHONES = [
  { src: '/landing/phone-someday.webp', alt: 'Someday on a phone: big list names, grouped', from: 34, turn: -7 },
  { src: '/landing/phone-days.webp', alt: 'Today on a phone, with the week above', from: 12, turn: 0 },
  { src: '/landing/phone-checkin.webp', alt: 'Check-in on a phone after a strong week: You really showed up', from: 52, turn: 7 },
]

const Phone = ({ phone, p, className }: { phone: (typeof PHONES)[number]; p: MotionValue<number>; className: string }) => {
  const transform = useTransform(p, (v) => {
    const left = 1 - Math.min(1, v / 0.8)
    return `translateY(${left * phone.from}%) rotate(${left * phone.turn}deg)`
  })
  return (
    <motion.div style={{ transform }} className={cn('w-[64vw] max-w-75 shrink-0', className)}>
      <Image
        src={phone.src}
        alt={phone.alt}
        width={720}
        height={1477}
        sizes="300px"
        className="w-full rounded-[38px] border-[7px] border-[#1c1b18] bg-[#1c1b18] shadow-[0_30px_60px_-24px_rgb(28_27_24/0.5)]"
      />
    </motion.div>
  )
}

/** Three real screens come up one after the other, and then the reminder arrives. */
export const PhoneShots = () => {
  const stage = useRef<HTMLDivElement>(null)
  const p = useScrub(stage, ['start end', 'end 1.1'])
  const note = useTransform(p, (v) => {
    const t = Math.min(1, Math.max(0, (v - 0.84) / 0.12))
    return `translateY(${(1 - t) * 28}px) scale(${0.9 + t * 0.1})`
  })
  const noteShown = useTransform(p, [0.84, 0.92], [0, 1])

  return (
    <div ref={stage} className="relative mt-14 flex items-start justify-center gap-5 lg:mt-20 lg:gap-12">
      {PHONES.map((phone, i) => (
        <Phone key={phone.src} phone={phone} p={p} className={i === 1 ? 'lg:mt-16' : ''} />
      ))}
      {/* A reminder as the phone shows it, in the app's own words. */}
      <motion.div
        style={{ transform: note, opacity: noteShown }}
        className="absolute bottom-[17%] left-[calc(50%-150px)] w-75 rounded-[24px] bg-bg p-4 text-text shadow-[0_24px_44px_-14px_rgb(28_27_24/0.5)] lg:left-[calc(50%-250px)]"
      >
        <p className="text-[17px] font-bold">{REMINDER.title}</p>
        <p className="mt-0.5 text-[15px] text-text-muted">{REMINDER.body}</p>
        <p className="mt-3 flex gap-5 text-[15px] font-bold text-primary">
          <span>Done</span>
          <span>In an hour</span>
        </p>
      </motion.div>
    </div>
  )
}
