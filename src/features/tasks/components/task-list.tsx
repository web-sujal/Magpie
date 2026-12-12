'use client'

import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useState, type ReactNode } from 'react'
import type { Place } from '@/data/commands/queries'
import { useRegisterColumn } from '@/features/keyboard/hooks/useBoard'
import { useUI } from '@/features/shell/store'
import type { Item, ListView } from '../hooks/items'
import { useTaskActions } from '../hooks/useTaskActions'
import TaskRow from './task-row'

import { placeKey, type DragData } from '../hooks/drop'

/** A draggable row. Done tasks stay put. */
const Sortable = ({ item, place, index, children }: { item: Item; place: Place; index: number; children: ReactNode }) => {
  const data: DragData & { ref: Item['ref']; text: string } = { kind: 'task', place, index, ref: item.ref, text: item.text }
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({
    id: item.id,
    data,
    disabled: item.done_at !== null,
  })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={isDragging ? 'opacity-30' : undefined}
      // No dnd-kit attributes: they make the row focusable, which drew a second ring around the selection
      // and took key presses away from the shortcuts. The keyboard has its own way to move tasks.
      {...listeners}
      role="listitem"
    >
      {children}
    </div>
  )
}

/** Open tasks grouped under headings, then done tasks. Used by day columns and Someday lists. */
const TaskList = ({ view, place, order }: { view: ListView; place: Place; order: number }) => {
  const actions = useTaskActions()
  const selection = useUI((s) => s.selection)
  const editing = useUI((s) => s.editing)
  const set = useUI((s) => s.set)
  const [born] = useState(() => performance.now())

  useRegisterColumn(
    {
      id: placeKey(place),
      place,
      items: [...view.visible, ...view.done].map((i) => ({ key: i.id, ref: i.ref, done: i.done_at !== null, kind: i.kind })),
    },
    order,
  )

  type Row = { item: Item; count?: number }
  const rows: Row[] = [
    ...view.groups.flatMap((g): Row[] =>
      g.heading
        ? [{ item: g.heading, count: g.tasks.length }, ...(g.heading.folded ? [] : g.tasks.map((item) => ({ item })))]
        : g.tasks.map((item) => ({ item })),
    ),
    ...view.done.map((item) => ({ item })),
  ]

  return (
    <SortableContext id={placeKey(place)} items={rows.map((r) => r.item.id)} strategy={verticalListSortingStrategy}>
      <div role="list" aria-label={placeKey(place)} className="flex flex-col gap-0.5">
        {rows.map(({ item, count }) => {
          const select = () =>
            set({
              selection: { key: item.id, ref: item.ref, place },
              // Touch: tapping the selected task again edits it.
              editing: selection?.key === item.id && matchMedia('(hover: none)').matches ? item.id : null,
            })
          const openIndex = view.open.findIndex((o) => o.id === item.id)
          return (
            <Sortable key={item.id} item={item} place={place} index={openIndex < 0 ? view.open.length : openIndex}>
              <TaskRow
                item={item}
                foldedCount={count}
                listBorn={born}
                selected={selection?.key === item.id}
                editing={editing === item.id}
                onSelect={select}
                onEdit={() => set({ selection: { key: item.id, ref: item.ref, place }, editing: item.id })}
                onSave={(text) => {
                  set({ editing: null })
                  void actions.edit(item.ref, { text })
                }}
                onCancel={() => set({ editing: null })}
                onToggle={(done) => void actions.setDone(item.ref, done)}
                onFold={() => void actions.fold(item.id)}
                onDetails={() =>
                  set({ details: { key: item.id, ref: item.ref, place }, selection: { key: item.id, ref: item.ref, place } })
                }
                onDelete={() => {
                  if (selection?.key === item.id) set({ selection: null })
                  void actions.remove(item.ref)
                }}
              />
            </Sortable>
          )
        })}
      </div>
    </SortableContext>
  )
}

export default TaskList
