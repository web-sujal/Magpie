'use client'

import { useId, useRef, useState } from 'react'
import { motion, useTransform, type MotionValue } from 'motion/react'
import { ChevronDown } from '@/components/icons'
import { cn } from '@/lib/cn'
import { useScrub } from '../hooks/useScrub'

const LISTS = [
  { name: 'Trips', items: ['Night train to Jaisalmer', 'Snow, anywhere', 'That lake Dev keeps talking about'] },
  { name: 'Books to read', items: ['Piranesi', 'The Overstory', 'Braiding Sweetgrass'] },
  { name: 'Learn', items: ['Make proper ramen', 'Swim properly', 'Three songs on guitar'] },
  { name: 'Fix one day', items: ['Balcony light', 'Wobbly chair'] },
]
/** How each one lies in the pile: across, down (px) and turned (degrees). */
const PILE = [
  [-30, 190, -9],
  [54, 60, 7],
  [-46, -40, -5],
  [38, -130, 10],
]

type ListProps = { list: (typeof LISTS)[number]; order: number; p: MotionValue<number>; open: boolean; onToggle: () => void }

const List = ({ list, order, p, open, onToggle }: ListProps) => {
  const id = useId()
  const [x, y, turn] = PILE[order]
  const transform = useTransform(() => {
    const left = (1 - p.get()) ** 1.3
    return `translate(${x * left}px, ${y * left}px) rotate(${turn * left}deg)`
  })
  return (
    <motion.div
      style={{ transform }}
      className={cn(
        'overflow-hidden bg-bg transition-[border-radius] duration-450 ease-emphasized',
        // The open one rounds off, like every picked thing in Magpie.
        open ? 'rounded-[36px]' : 'rounded-[8px]',
        order === 0 && 'rounded-t-[36px]',
        order === LISTS.length - 1 && 'rounded-b-[36px]',
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
        className="flex w-full items-center justify-between rounded-[inherit] px-6 py-5 text-left -outline-offset-4 transition-colors hover:bg-surface-low lg:px-8 lg:py-6"
      >
        <span className="font-display text-[clamp(30px,4vw,46px)] leading-none font-extrabold tracking-[-0.025em]">{list.name}</span>
        <span className="flex items-center gap-3 text-[17px] font-semibold text-text-muted tabular-nums">
          {list.items.length}
          <ChevronDown className={cn('size-6 transition-transform duration-450 ease-emphasized', open && 'rotate-180')} />
        </span>
      </button>
      {/* One row that grows from nothing to its content's height: nothing to measure, and it turns back midway. */}
      <div
        id={id}
        inert={!open}
        className={cn('grid transition-[grid-template-rows] duration-450 ease-emphasized', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}
      >
        <ul className="min-h-0 overflow-hidden px-6 text-[17px] font-medium lg:px-8">
          {list.items.map((item, i) => (
            <li
              key={item}
              style={{ transitionDelay: open ? `${90 + i * 45}ms` : '0ms' }}
              className={cn(
                'flex items-center gap-3 pt-1 pb-4 transition-[opacity,translate] ease-out last:pb-7',
                open ? 'duration-300' : '-translate-y-3 opacity-0 duration-150',
              )}
            >
              <span className="size-6 shrink-0 rounded-[8px] border-2 border-outline" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </motion.div>
  )
}

/** A messy pile that the scroll sorts into the phone's Someday: big list names in one connected group. */
const SomedayLists = () => {
  const pile = useRef<HTMLDivElement>(null)
  const p = useScrub(pile, ['start 0.95', 'start 0.35'])
  const [open, setOpen] = useState<string | null>(LISTS[0].name)
  return (
    <div ref={pile} className="grid gap-1 text-text max-lg:order-2">
      {LISTS.map((list, i) => (
        <List
          key={list.name}
          list={list}
          order={i}
          p={p}
          open={open === list.name}
          onToggle={() => setOpen(open === list.name ? null : list.name)}
        />
      ))}
    </div>
  )
}

export default SomedayLists
