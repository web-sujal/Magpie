'use client'

import type { Place } from '@/data/commands/queries'
import { useRegisterColumn } from '@/features/keyboard/hooks/useBoard'
import { useUI } from '@/features/shell/store'
import type { Item, ListView } from '../hooks/items'
import { useTaskActions } from '../hooks/useTaskActions'
import TaskRow from './task-row'

const placeKey = (place: Place) => ('day' in place ? `day:${place.day}` : `list:${place.listId}`)

/** Open tasks grouped under headings, then done tasks. Used by day columns and Someday lists. */
const TaskList = ({ view, place, order }: { view: ListView; place: Place; order: number }) => {
  const actions = useTaskActions()
  const selection = useUI((s) => s.selection)
  const editing = useUI((s) => s.editing)
  const set = useUI((s) => s.set)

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
    <div role="list" aria-label={placeKey(place)} className="flex flex-col gap-0.5">
      {rows.map(({ item, count }) => {
        const select = () => set({ selection: { key: item.id, ref: item.ref, place }, editing: null })
        return (
          <TaskRow
            key={item.id}
            item={item}
            foldedCount={count}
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
            onDetails={() => set({ details: { key: item.id, ref: item.ref, place }, selection: { key: item.id, ref: item.ref, place } })}
            onDelete={() => {
              if (selection?.key === item.id) set({ selection: null })
              void actions.remove(item.ref)
            }}
          />
        )
      })}
    </div>
  )
}

export default TaskList
