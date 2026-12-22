'use client'

import { MoreVertical } from '@/components/icons'
import { useState } from 'react'
import { LIMITS } from '@/domain/tasks/types'
import Menu from '@/components/shared/menu'
import { useToast } from '@/features/shell/toast'
import AddTask from '@/features/tasks/components/add-task'
import TaskList from '@/features/tasks/components/task-list'
import { useDropTarget } from '@/features/tasks/hooks/useDropTarget'
import { useTaskActions } from '@/features/tasks/hooks/useTaskActions'
import { cn } from '@/lib/cn'
import type { ListWithTasks } from '../hooks/useSomeday'
import { useSomedayActions } from '../hooks/useSomedayActions'
import RenameField from './rename-field'

/** A Someday list. ⋮ replaces the count on hover or focus; right-click or tapping the name opens it too. */
const ListCard = ({
  list,
  order,
  renaming,
  onRenamed,
  phone = false,
}: {
  list: ListWithTasks
  order: number
  renaming: boolean
  onRenamed: () => void
  /** Full screen on the phone: big name, no add row (the composer adds). */
  phone?: boolean
}) => {
  const tasks = useTaskActions()
  const someday = useSomedayActions()
  const toast = useToast((s) => s.show)
  const [menu, setMenu] = useState(false)
  const [editing, setEditing] = useState(renaming)
  const { setNodeRef: dropRef, isOver } = useDropTarget({ listId: list.id }, list.view.open.length)

  const remove = async () => {
    await someday.deleteList(list.id)
    toast({ message: `Deleted “${list.name}”`, action: { label: 'Undo', run: () => void someday.undo() } })
  }

  return (
    <section
      ref={dropRef}
      aria-label={list.name}
      onContextMenu={(e) => {
        e.preventDefault()
        setMenu(true)
      }}
      className={cn(
        'flex flex-col overflow-hidden rounded-list outline-2 -outline-offset-2 transition-[outline-color] duration-120',
        phone ? 'min-h-0 flex-1 bg-surface' : 'h-full max-w-[460px] min-w-[270px] flex-[1_0_270px] bg-surface-low',
        isOver ? 'outline-primary' : 'outline-transparent',
      )}
    >
      <header className="group flex items-center gap-2 px-4 pt-3.5 pb-1.5">
        {editing ? (
          <RenameField
            label="List name"
            initial={list.name}
            max={LIMITS.listName}
            onSave={(v) => {
              setEditing(false)
              onRenamed()
              void someday.renameList(list.id, v)
            }}
            onCancel={() => {
              setEditing(false)
              onRenamed()
            }}
            className="min-w-0 flex-1 rounded-md bg-surface-high px-1 font-display text-[16px] font-extrabold outline-none"
          />
        ) : (
          <h3
            onClick={() => matchMedia('(hover: none)').matches && setMenu(true)}
            onDoubleClick={() => setEditing(true)}
            className={cn('min-w-0 flex-1 truncate font-display font-extrabold', phone ? 'text-[26px]' : 'text-[16px]')}
          >
            {list.name}
          </h3>
        )}
        <Menu
          open={menu}
          onClose={() => setMenu(false)}
          align="end"
          items={[
            { label: 'Rename', onSelect: () => setEditing(true) },
            { label: 'Delete list', onSelect: () => void remove(), danger: true },
          ]}
        >
          <span className="relative grid h-7 min-w-7 place-items-center">
            <span
              className={cn(
                'text-[12.5px] font-semibold text-text-muted transition-opacity group-focus-within:opacity-0 group-hover:opacity-0',
                menu && 'opacity-0',
              )}
            >
              {list.view.count || ''}
            </span>
            <button
              type="button"
              aria-label={`${list.name} menu`}
              onClick={() => setMenu((m) => !m)}
              className={cn(
                'absolute inset-0 grid place-items-center rounded-full opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-surface-highest focus:opacity-100',
                menu && 'opacity-100',
              )}
            >
              <MoreVertical className="size-4" />
            </button>
          </span>
        </Menu>
      </header>
      <div className={cn('min-h-0 flex-1 overflow-y-auto px-2 pt-0.75', phone ? 'pb-40' : 'scroll-fade pb-4.5')}>
        <TaskList view={list.view} place={{ listId: list.id }} order={order} />
      </div>
      {!phone && (
        <div className="px-2 pb-2.5">
          <AddTask id={`add-${list.id}`} day={null} onAdd={(text, dismissed) => void tasks.add({ listId: list.id }, text, dismissed)} />
        </div>
      )}
    </section>
  )
}

export default ListCard
