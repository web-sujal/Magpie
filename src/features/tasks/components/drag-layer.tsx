'use client'

import {
  closestCenter,
  DndContext,
  DragOverlay,
  MouseSensor,
  pointerWithin,
  rectIntersection,
  TouchSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { useState, type CSSProperties, type ReactNode } from 'react'
import { dayName } from '@/domain/dates/dates'
import { onScreen } from '@/features/keyboard/hooks/useBoard'
import { usePhone } from '@/features/shell/hooks/useMedia'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI } from '@/features/shell/store'
import { useToast } from '@/features/shell/toast'
import { cn } from '@/lib/cn'
import { haptic } from '@/lib/feedback'
import type { Item } from '../hooks/items'
import { dropIndex, placeKey, type ArrangeData, type DragData, type DropData } from '../hooks/drop'
import { DroppedContext, type Dropped } from '../hooks/useDroppedOrder'
import { useTaskActions } from '../hooks/useTaskActions'
import { HIGHLIGHT_CLASS } from './task-row'

const SETTLE = { duration: 160, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }

/** If a move never lands (its write failed), the list goes back to what is stored. */
const GIVE_UP_MS = 600

type Data = DragData | DropData | ArrangeData
const dataOf = (c: { data: { current?: unknown } } | undefined) => c?.data.current as Data | undefined

/** A tab goes between tabs. A list goes between lists, or into a tab that is not on show. */
const arranging = (active: ArrangeData, args: Parameters<CollisionDetection>[0]) => {
  const only = (fits: (d: ArrangeData) => boolean) => ({
    ...args,
    droppableContainers: args.droppableContainers.filter((c) => {
      const data = dataOf(c)
      return (data?.kind === 'list' || data?.kind === 'tab') && fits(data)
    }),
  })
  if (active.kind === 'tab') return closestCenter(only((d) => d.kind === 'tab'))
  const lists = only((d) => d.kind === 'list')
  const hits = pointerWithin(lists)
  if (hits.length) return hits
  const tabs = pointerWithin(only((d) => d.kind === 'tab' && !d.open))
  return tabs.length ? tabs : rectIntersection(lists)
}

/** Prefer the task under the pointer; fall back to the column it is over. */
const collision: CollisionDetection = (all) => {
  const active = dataOf(all.active)
  if (active?.kind === 'list' || active?.kind === 'tab') return arranging(active, all)
  const args = {
    ...all,
    droppableContainers: all.droppableContainers.filter((c) => ['task', 'container'].includes(dataOf(c)?.kind ?? '')),
  }
  const hits = pointerWithin(args)
  const task = hits.find((h) => h.data?.droppableContainer.data.current?.kind === 'task')
  if (task) return [task]
  return hits.length ? hits : rectIntersection(args)
}

/**
 * Drag and drop for days and Someday: tasks, lists and tabs. Mouse drags after a small move; touch
 * needs a long press so scrolling still works.
 */
const DragLayer = ({ children }: { children: ReactNode }) => {
  const actions = useTaskActions()
  const set = useUI((s) => s.set)
  const [dragging, setDragging] = useState<Item | null>(null)
  const [arranged, setArranged] = useState<{ data: ArrangeData; grip: string } | null>(null)
  // Dropped in another list: the row is already there, so the lifted copy must not fly back to where it came from.
  const [crossed, setCrossed] = useState(false)
  const [dropped, setDropped] = useState<Dropped | null>(null)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 280, tolerance: 8 } }),
  )

  // Over a small day in the phone's week strip the row moves down, over a tab a list shrinks: what is under it stays in sight.
  const [aside, setAside] = useState(false)
  const phone = usePhone()
  const today = useToday()

  const onStart = (e: DragStartEvent) => {
    haptic('lift')
    setAside(false)
    setCrossed(false)
    set({ editing: null })
    const data = dataOf(e.active)
    if (data?.kind === 'list' || data?.kind === 'tab') {
      const from = e.activatorEvent
      const at = 'touches' in from ? (from as TouchEvent).touches[0] : (from as MouseEvent)
      const box = e.active.rect.current.initial
      setArranged({ data, grip: box ? `${at.clientX - box.left}px ${at.clientY - box.top}px` : 'top' })
    } else setDragging((data as unknown as { item: Item }).item)
  }

  const onArranged = (e: DragEndEvent, moved: ArrangeData) => {
    const over = dataOf(e.over ?? undefined) as ArrangeData | undefined
    if (!over) return
    if (e.active.id === e.over!.id) {
      if (Math.hypot(e.delta.x, e.delta.y) < 8) moved.still?.()
      return
    }
    const away = moved.land?.(over) ?? false
    setCrossed(away)
    hold({
      active: String(e.active.id),
      over: String(e.over!.id),
      height: e.active.rect.current.initial?.height ?? 0,
      left: away ? moved.tab : undefined,
    })
    haptic('drop')
  }

  const hold = (drop: Dropped) => {
    setDropped(drop)
    setTimeout(() => setDropped((now) => (now === drop ? null : now)), GIVE_UP_MS)
  }

  const onEnd = (e: DragEndEvent) => {
    setDragging(null)
    setArranged(null)
    const moved = dataOf(e.active)
    if (moved?.kind === 'list' || moved?.kind === 'tab') return onArranged(e, moved)
    const active = e.active.data.current as (DragData & { ref: Parameters<typeof actions.move>[0] }) | undefined
    const over = e.over?.data.current as DragData | DropData | undefined
    if (!active || !over) return
    if (e.active.id === e.over?.id) {
      // Held and let go where it was: that selects it, as holding does everywhere on Android.
      if (phone && Math.hypot(e.delta.x, e.delta.y) < 8)
        set({ selection: { key: String(e.active.id), ref: active.ref, place: active.place } })
      return
    }
    const { place, index } = dropIndex(active, over)
    setCrossed(placeKey(active.place) !== placeKey(over.place))
    hold({ active: String(e.active.id), over: String(e.over!.id), height: e.active.rect.current.initial?.height ?? 0 })
    void actions.move(active.ref, place, index).then(() => {
      // Dropped on a day in the week strip: it is out of sight now.
      if (phone && 'day' in place && !onScreen(placeKey(place)))
        useToast
          .getState()
          .show({ message: `Moved to ${dayName(place.day, today)}`, action: { label: 'Undo', run: () => void actions.undo() } })
    })
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={onStart}
      // Each place it could land is felt as it goes by.
      onDragOver={(e) => {
        const over = dataOf(e.over ?? undefined)
        setAside(over?.kind === 'container' ? over.week === true : over?.kind === 'tab')
        if (e.over && e.over.id !== e.active.id) haptic('step')
      }}
      onDragEnd={onEnd}
      onDragCancel={() => {
        setDragging(null)
        setArranged(null)
      }}
    >
      <DroppedContext value={dropped}>{children}</DroppedContext>
      <DragOverlay dropAnimation={crossed ? null : SETTLE}>
        {dragging && <Lifted item={dragging} aside={aside} />}
        {arranged && (
          <div data-lifted className="h-full cursor-grabbing" style={{ '--grip': arranged.grip } as CSSProperties}>
            {arranged.data.lifted?.(aside && arranged.data.kind === 'list')}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}

/** The row in your hand: the same row, lifted off the page. dnd-kit gives it the size of the one it left. */
const Lifted = ({ item, aside }: { item: Item; aside: boolean }) => (
  <div
    data-lifted
    className={cn(
      'flex h-full rotate-[0.8deg] animate-lift cursor-grabbing items-start gap-3 rounded-row px-2 py-1.75 shadow-[0_14px_30px_-10px_rgb(40_20_10/0.38)] [@media(hover:none)]:py-3',
      item.highlight ? HIGHLIGHT_CLASS[item.highlight] : 'bg-bg',
      'transition-[translate,scale] duration-150 ease-out',
      aside && 'translate-y-14 scale-90',
    )}
  >
    {item.kind === 'task' && (
      <span className={cn('size-6 shrink-0 border-2 border-current/50', item.done_at ? 'rounded-full bg-current/50' : 'rounded-lg')} />
    )}
    <span
      className={cn(
        item.kind === 'task'
          ? 'min-w-0 text-[15px] leading-6 font-medium break-words whitespace-pre-line phone:text-[16px]'
          : 'px-1 text-[11.5px] font-bold tracking-[0.1em] text-text-muted uppercase',
        item.done_at && 'line-through opacity-60',
      )}
    >
      {item.text}
    </span>
  </div>
)

export default DragLayer
