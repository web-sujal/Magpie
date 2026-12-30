'use client'

import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from '@/components/icons'
import { useState, type ReactNode } from 'react'
import { keepsPlace } from '@/domain/order/order'
import type { Place } from '@/data/commands/queries'
import { useRegisterColumn } from '@/features/keyboard/hooks/useBoard'
import { usePhone } from '@/features/shell/hooks/useMedia'
import { useUI } from '@/features/shell/store'
import { cn } from '@/lib/cn'
import type { Item, ListView } from '../hooks/items'
import { useTaskActions } from '../hooks/useTaskActions'
import AddBelow from './add-below'
import TaskRow from './task-row'
import TaskSwipe from './task-swipe'

import { startBelow } from '../hooks/below'
import { placeKey, type DragData } from '../hooks/drop'
import { useDroppedOrder } from '../hooks/useDroppedOrder'
import { ROW_GAP, useMakesRoom } from '../hooks/useMakesRoom'
import { useReorderGlide } from '../hooks/useReorderGlide'

/** A draggable row. A day's done tasks stay put. Others make room for the one being dragged, from this list or another. */
const Sortable = ({
  item,
  place,
  index,
  pushed,
  children,
}: {
  item: Item
  place: Place
  index: number
  /** Room held open above this row for one just dropped here from another list. */
  pushed: number
  children: (isDragging: boolean) => ReactNode
}) => {
  const data: DragData & { ref: Item['ref']; item: Item } = { kind: 'task', place, index, ref: item.ref, item }
  const { ref, style, listeners, isDragging } = useMakesRoom({ id: item.id, data, disabled: !keepsPlace(item), pushed })
  return (
    <div
      ref={ref}
      style={style}
      className={isDragging ? 'opacity-30' : undefined}
      // No dnd-kit attributes: they make the row focusable, which drew a second ring around the selection
      // and took key presses away from the shortcuts. The keyboard has its own way to move tasks.
      {...listeners}
      role="listitem"
    >
      {children(isDragging)}
    </div>
  )
}

/** On the lower edge of the phone's selected task: what is added next goes there. Easier to hit than it looks. */
const PlusBelow = ({ onClick, heading }: { onClick: () => void; heading: boolean }) => (
  <button
    type="button"
    aria-label="Add below"
    // The row under it is held to be dragged, and slides away. Not from here.
    onPointerDown={(e) => e.stopPropagation()}
    onTouchStart={(e) => e.stopPropagation()}
    onClick={onClick}
    className={cn(
      'absolute -bottom-4 grid size-8 animate-pop place-items-center rounded-[16px] bg-primary text-on-primary shadow-md transition-morph after:absolute after:-inset-2 active:scale-90 active:rounded-[10px]',
      // Clear of a heading's arrow.
      heading ? 'right-14' : 'right-5',
    )}
  >
    <Plus className="size-5" />
  </button>
)

/** Tasks grouped under headings, then a day's done tasks. Used by day columns and Someday lists. */
const TaskList = ({ view, place, order }: { view: ListView; place: Place; order: number }) => {
  const actions = useTaskActions()
  const selection = useUI((s) => s.selection)
  const editing = useUI((s) => s.editing)
  const set = useUI((s) => s.set)
  const swiped = useUI((s) => s.swiped)
  const below = useUI((s) => s.below)
  const phone = usePhone()
  const [born] = useState(() => performance.now())

  useRegisterColumn(
    {
      id: placeKey(place),
      place,
      items: [...view.visible, ...view.done].map((i) => ({
        key: i.id,
        ref: i.ref,
        done: i.done_at !== null,
        placed: keepsPlace(i),
        kind: i.kind,
        folded: i.folded,
        text: i.text,
      })),
    },
    order,
  )

  type Row = { item: Item; count?: string }
  /** The phone also says how far along a folded group is. */
  const countOf = (tasks: Item[]) => {
    const done = tasks.filter((t) => t.done_at).length
    return phone && done ? `${done}/${tasks.length}` : `${tasks.length}`
  }
  const stored: Row[] = [
    ...view.groups.flatMap((g): Row[] =>
      g.heading
        ? [{ item: g.heading, count: countOf(g.tasks) }, ...(g.heading.folded ? [] : g.tasks.map((item) => ({ item })))]
        : g.tasks.map((item) => ({ item })),
    ),
    ...view.done.map((item) => ({ item })),
  ]
  const storedIds = stored.map((r) => r.item.id)
  const stamp = (list: Row[]) => list.map((r) => `${r.item.id}@${r.item.updated_at}`).join()
  const { ids, gap, here } = useDroppedOrder(storedIds, stored.length - view.done.length, `drop:${placeKey(place)}`, stamp(stored))
  const rows = ids === storedIds ? stored : ids.map((id) => stored[storedIds.indexOf(id)])
  const listRef = useReorderGlide(ids, stamp(rows), here)

  /** The row the open field is under. The newest one it was put under may not be drawn yet, so then the one before. */
  const under = phone ? undefined : below?.trail.findLast((id) => ids.includes(id))

  return (
    <SortableContext id={placeKey(place)} items={ids} strategy={verticalListSortingStrategy}>
      <div ref={listRef} role="list" aria-label={placeKey(place)} className="flex flex-col gap-0.5">
        {rows.flatMap(({ item, count }, i) => {
          const self = { key: item.id, ref: item.ref, place }
          const openDetails = () => set({ details: self, selection: self })
          const select = () => {
            if (editing === item.id) return
            // Touch: tapping the selected task again opens its details.
            if (selection?.key === item.id && matchMedia('(hover: none)').matches) openDetails()
            else set({ selection: self, editing: null })
          }
          const remove = () => {
            if (selection?.key === item.id) set({ selection: null })
            void actions.remove(item.ref)
          }
          const openIndex = view.open.findIndex((o) => o.id === item.id)
          const plus = phone && selection?.key === item.id && keepsPlace(item) && editing !== item.id && swiped !== item.id
          // One flat list, so the field stays the same one as it moves down: rebuilt, it would lose what is being typed.
          return [
            <Sortable
              key={item.id}
              item={item}
              place={place}
              index={openIndex < 0 ? view.open.length : openIndex}
              pushed={gap && i >= gap.at ? gap.height + ROW_GAP : 0}
            >
              {(isDragging) => {
                const row = (
                  <TaskRow
                    item={item}
                    foldedCount={count}
                    listBorn={born}
                    selected={selection?.key === item.id}
                    editing={editing === item.id}
                    onSelect={select}
                    onEdit={() => set({ selection: self, editing: item.id })}
                    onSave={(text, dismissed) => {
                      set({ editing: null })
                      void actions.rename(item.ref, text, dismissed)
                    }}
                    onCancel={() => set({ editing: null })}
                    onToggle={(done) => void actions.setDone(item.ref, done)}
                    onFold={() => {
                      // What was selected may be about to disappear, and the toolbar is about it.
                      if (phone) set({ selection: null, editing: null })
                      void actions.fold(item.id)
                    }}
                    onDetails={openDetails}
                    onDelete={remove}
                  />
                )
                // On a heading a swipe turns the day.
                const shown =
                  phone && item.kind === 'task' ? (
                    <TaskSwipe self={self} onDelete={remove} disabled={isDragging || editing === item.id}>
                      {row}
                    </TaskSwipe>
                  ) : (
                    row
                  )
                return !phone ? (
                  shown
                ) : (
                  <div className={plus && !isDragging ? 'relative z-10' : undefined}>
                    {shown}
                    {plus && !isDragging && <PlusBelow heading={item.kind === 'heading'} onClick={() => startBelow(self)} />}
                  </div>
                )
              }}
            </Sortable>,
            under === item.id && <AddBelow key="add-below" place={place} under={item.id} />,
          ]
        })}
      </div>
    </SortableContext>
  )
}

export default TaskList
