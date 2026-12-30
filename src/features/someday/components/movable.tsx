'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { ReactNode } from 'react'
import type { ArrangeData } from '@/features/tasks/hooks/drop'
import { useJustLeft } from '@/features/tasks/hooks/useDroppedOrder'
import { cn } from '@/lib/cn'
import type { ListWithTasks, SomedayView } from '../hooks/useSomeday'
import { listKey, tabKey } from '../hooks/useArrange'

export type Grip = ReturnType<typeof useSortable>['listeners']

/** More than fits on the card in the hand. */
const MOST_ROWS = 12

/** A list lifted off the page. Over a tab it shrinks towards the pointer, so the tab stays in sight. */
const LiftedList = ({ list, small }: { list: ListWithTasks; small: boolean }) => (
  <div
    className={cn(
      'h-full origin-(--grip) overflow-hidden rounded-list bg-surface-low px-4 pt-3.5 shadow-[0_22px_48px_-12px_rgb(40_20_10/0.4)] transition-[scale,rotate] duration-180 ease-out',
      small ? 'scale-42 -rotate-2' : 'scale-102 -rotate-1',
    )}
  >
    <h3 className="truncate pb-2.5 font-display text-[16px] leading-7 font-extrabold">{list.name}</h3>
    {list.view.visible.slice(0, MOST_ROWS).map((item) =>
      item.kind === 'heading' ? (
        <p key={item.id} className="px-1 py-2.5 text-[11.5px] font-bold tracking-[0.1em] text-text-muted uppercase">
          {item.text}
        </p>
      ) : (
        <p
          key={item.id}
          className={cn('flex items-start gap-3 py-1.75 text-[15px] leading-6 font-medium', item.done_at && 'line-through opacity-60')}
        >
          <span className={cn('size-6 shrink-0 border-2 border-current/50', item.done_at ? 'rounded-full bg-current/50' : 'rounded-lg')} />{' '}
          {item.text}
        </p>
      ),
    )}
  </div>
)

/** A list's place in the row. Its name is the handle, so grabbing a task never picks up the list. */
export const MovableList = ({
  list,
  index,
  land,
  children,
}: {
  list: ListWithTasks
  index: number
  land: ArrangeData['land']
  children: (grip: Grip) => ReactNode
}) => {
  const data: ArrangeData = {
    kind: 'list',
    id: list.id,
    index,
    tab: list.tab_id,
    land,
    lifted: (small) => <LiftedList list={list} small={small} />,
  }
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id: listKey(list.id), data })
  const left = useJustLeft(listKey(list.id), list.tab_id)
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn('h-full max-w-[460px] min-w-[270px] flex-[1_0_270px]', (isDragging || left) && 'opacity-0')}
    >
      {children(listeners)}
    </div>
  )
}

/** A tab's place in the bar. Also where a list from another tab can be dropped. */
export const MovableTab = ({
  tab,
  index,
  open,
  land,
  children,
}: {
  tab: SomedayView['tabs'][number]
  index: number
  open: boolean
  land: ArrangeData['land']
  /** `into`: a list is held over it. */
  children: (into: boolean) => ReactNode
}) => {
  const data: ArrangeData = {
    kind: 'tab',
    id: tab.id,
    index,
    open,
    land,
    lifted: () => (
      <span
        className={cn(
          'flex h-10 items-center rounded-[20px] px-4 text-[14px] font-bold whitespace-nowrap shadow-[0_14px_30px_-10px_rgb(40_20_10/0.38)]',
          open ? 'bg-primary text-on-primary' : 'bg-surface-highest',
        )}
      >
        {tab.name}
      </span>
    ),
  }
  const { setNodeRef, listeners, transform, transition, isDragging, isOver, active } = useSortable({ id: tabKey(tab.id), data })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn('shrink-0', isDragging && 'opacity-0')}
      {...listeners}
    >
      {children(isOver && (active?.data.current as ArrangeData | undefined)?.kind === 'list')}
    </div>
  )
}
