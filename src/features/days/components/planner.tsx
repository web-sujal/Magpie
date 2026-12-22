'use client'

import { useRef, useState } from 'react'
import SomedayPanel from '@/features/someday/components/someday-panel'
import DragLayer from '@/features/tasks/components/drag-layer'
import { useSomedaySize } from '@/features/someday/hooks/useSomedaySize'
import { cn } from '@/lib/cn'
import DaysBoard from './days-board'

/** Days on top, Someday below. Someday's top edge follows the pointer, then snaps to hidden, half or full. */
const Planner = () => {
  const [size, setSize] = useSomedaySize()
  const box = useRef<HTMLDivElement>(null)
  // While dragging: the share of the planner the days take (0..1); null when not dragging.
  const [daysShare, setDaysShare] = useState<number | null>(null)

  const drag = (e: React.PointerEvent) => {
    e.preventDefault()
    const el = box.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    // Size changes wait for release: full size is another route, and switching mid-drag would remount us.
    let below = (rect.bottom - e.clientY) / rect.height
    const follow = () => setDaysShare(Math.min(0.9, Math.max(0.1, 1 - below)))
    if (size === 'hidden') {
      setSize('half')
      follow()
    }
    const onMove = (ev: PointerEvent) => {
      below = (rect.bottom - ev.clientY) / rect.height
      follow()
    }
    const onUp = () => {
      const next = below < 0.18 ? 'hidden' : below > 0.7 ? 'full' : 'half'
      // Going full opens another page: hold the edge where it was let go until that page takes over.
      if (next !== 'full' || size === 'full') setDaysShare(null)
      setSize(next)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  return (
    <DragLayer>
      <div ref={box} className={cn('flex min-h-0 flex-1 flex-col gap-3', daysShare !== null && 'select-none')}>
        <div
          style={daysShare === null ? undefined : { flex: 'none', height: `calc(${daysShare * 100}% - 6px)` }}
          className={size === 'full' ? 'flex-none' : size === 'half' ? 'flex min-h-0 flex-[1.35] flex-col' : 'flex min-h-0 flex-1 flex-col'}
        >
          <DaysBoard compact={size === 'full'} />
        </div>
        <SomedayPanel onDragEdge={drag} dragging={daysShare !== null} />
      </div>
    </DragLayer>
  )
}

export default Planner
