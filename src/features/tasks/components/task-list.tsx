'use client'

import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useState, type ReactNode } from 'react'
import type { Place } from '@/data/commands/queries'
import { useRegisterColumn } from '@/features/keyboard/hooks/useBoard'
import { usePhone } from '@/features/shell/hooks/useMedia'
import { useUI } from '@/features/shell/store'
import type { Item, ListView } from '../hooks/items'
import { useTaskActions } from '../hooks/useTaskActions'
import TaskRow from './task-row'
import TaskSwipe from './task-swipe'

import { placeKey, type DragData } from '../hooks/drop'
import { useDroppedOrder } from '../hooks/useDroppedOrder'
import { useReorderGlide } from '../hooks/useReorderGlide'

/** The gap-0.5 between rows. */
const ROW_GAP = 2

/** A draggable row. Done tasks stay put. Others make room for the one being dragged, from this list or another. */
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
  const {
    setNodeRef,
    listeners,
    transform,
    transition,
    isDragging,
    active,
    activeIndex,
    overIndex,
    index: at,
  } = useSortable({
    id: item.id,
    data,
    disabled: item.done_at !== null,
  })
  // dnd-kit only makes room within one list; a visitor from another opens its gap here.
  const visiting = active !== null && activeIndex < 0
  const room = visiting && overIndex >= 0 && at >= overIndex ? (active.rect.current.initial?.height ?? 0) + ROW_GAP : pushed
  return (
    <div
      ref={setNodeRef}
      style={{
        transform: room ? `translateY(${room}px)` : CSS.Translate.toString(transform),
        transition: visiting ? 'transform 160ms var(--ease-out)' : transition,
      }}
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

/** Open tasks grouped under headings, then done tasks. Used by day columns and Someday lists. */
const TaskList = ({ view, place, order }: { view: ListView; place: Place; order: number }) => {
  const actions = useTaskActions()
  const selection = useUI((s) => s.selection)
  const editing = useUI((s) => s.editing)
  const set = useUI((s) => s.set)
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
        kind: i.kind,
        folded: i.folded,
      })),
    },
    order,
  )

  type Row = { item: Item; count?: number }
  const stored: Row[] = [
    ...view.groups.flatMap((g): Row[] =>
      g.heading
        ? [{ item: g.heading, count: g.tasks.length }, ...(g.heading.folded ? [] : g.tasks.map((item) => ({ item })))]
        : g.tasks.map((item) => ({ item })),
    ),
    ...view.done.map((item) => ({ item })),
  ]
  const storedIds = stored.map((r) => r.item.id)
  const stamp = (list: Row[]) => list.map((r) => `${r.item.id}@${r.item.updated_at}`).join()
  const { ids, gap, here } = useDroppedOrder(storedIds, stored.length - view.done.length, `drop:${placeKey(place)}`, stamp(stored))
  const rows = ids === storedIds ? stored : ids.map((id) => stored[storedIds.indexOf(id)])
  const listRef = useReorderGlide(ids, stamp(rows), here)

  return (
    <SortableContext id={placeKey(place)} items={ids} strategy={verticalListSortingStrategy}>
      <div ref={listRef} role="list" aria-label={placeKey(place)} className="flex flex-col gap-0.5">
        {rows.map(({ item, count }, i) => {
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
          return (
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
                    onFold={() => void actions.fold(item.id)}
                    onDetails={openDetails}
                    onDelete={remove}
                  />
                )
                // On a heading a swipe turns the day.
                return phone && item.kind === 'task' ? (
                  <TaskSwipe self={self} onDelete={remove} disabled={isDragging || editing === item.id}>
                    {row}
                  </TaskSwipe>
                ) : (
                  row
                )
              }}
            </Sortable>
          )
        })}
      </div>
    </SortableContext>
  )
}

export default TaskList
