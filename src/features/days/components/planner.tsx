'use client'

import { useRef } from 'react'
import SomedayPanel from '@/features/someday/components/someday-panel'
import DragLayer from '@/features/tasks/components/drag-layer'
import type { SomedaySize } from '@/features/shell/store'
import { useSomedaySize } from '@/features/someday/hooks/useSomedaySize'
import DaysBoard from './days-board'

/** Days on top, Someday below. Dragging Someday's top edge snaps to hidden, half or full. */
const Planner = () => {
  const [size, setSize] = useSomedaySize()
  const box = useRef<HTMLDivElement>(null)

  const drag = (e: React.PointerEvent) => {
    e.preventDefault()
    const el = box.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    let current = size
    const onMove = (ev: PointerEvent) => {
      const below = (rect.bottom - ev.clientY) / rect.height
      const next: SomedaySize = below < 0.18 ? 'hidden' : below > 0.7 ? 'full' : 'half'
      if (next !== current) {
        current = next
        setSize(next)
      }
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  return (
    <DragLayer>
      <div ref={box} className="flex min-h-0 flex-1 flex-col gap-3">
        <div
          className={size === 'full' ? 'flex-none' : size === 'half' ? 'flex min-h-0 flex-[1.35] flex-col' : 'flex min-h-0 flex-1 flex-col'}
        >
          <DaysBoard compact={size === 'full'} />
        </div>
        <SomedayPanel onDragEdge={drag} />
      </div>
    </DragLayer>
  )
}

export default Planner
