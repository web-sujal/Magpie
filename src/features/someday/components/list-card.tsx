'use client'

import { ChevronLeft, MoreVertical } from '@/components/icons'
import { useState } from 'react'
import { LIMITS, type Tab } from '@/domain/tasks/types'
import Menu from '@/components/shared/menu'
import EmptyDay from '@/features/days/components/empty-day'
import { useBackLayer } from '@/features/phone/hooks/useBackLayer'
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
  tabs,
  order,
  renaming,
  onRenamed,
  phone = false,
  onBack,
}: {
  list: ListWithTasks
  /** Every tab: the menu offers to move the list to the others. */
  tabs: readonly Tab[]
  order: number
  renaming: boolean
  onRenamed: () => void
  /** Full screen on the phone: big name, no add row (the composer adds). */
  phone?: boolean
  onBack?: () => void
}) => {
  const tasks = useTaskActions()
  const someday = useSomedayActions()
  const toast = useToast((s) => s.show)
  const [menu, setMenu] = useState(false)
  const [editing, setEditing] = useState(renaming)
  const empty = list.view.open.length === 0 && list.view.done.length === 0
  useBackLayer(phone && menu, () => setMenu(false))
  const { setNodeRef: dropRef, isOver } = useDropTarget({ listId: list.id }, list.view.open.length)

  const remove = async () => {
    await someday.deleteList(list.id)
    toast({ message: `Deleted “${list.name}”`, action: { label: 'Undo', run: () => void someday.undo() } })
  }

  const moveTo = async (tab: Tab) => {
    await someday.moveList(list.id, tab.id)
    toast({ message: `Moved “${list.name}” to ${tab.name}`, action: { label: 'Undo', run: () => void someday.undo() } })
  }

  return (
    <section
      ref={dropRef}
      aria-label={list.name}
      onContextMenu={(e) => {
        e.preventDefault()
        // On the phone, holding a task picks it up.
        if (!phone) setMenu(true)
      }}
      className={cn(
        'flex flex-col overflow-hidden rounded-list outline-2 -outline-offset-2 transition-[outline-color] duration-120 [--row-bg:var(--surface-low)]',
        phone
          ? 'min-h-0 flex-1 rounded-t-column rounded-b-none bg-surface-low'
          : 'h-full max-w-[460px] min-w-[270px] flex-[1_0_270px] bg-surface-low',
        isOver ? 'outline-primary' : 'outline-transparent',
      )}
    >
      <header className={cn('group flex items-center', phone ? 'gap-1 px-1.5 pt-2 pb-1' : 'gap-2 px-4 pt-3.5 pb-1.5')}>
        {onBack && (
          <button
            type="button"
            aria-label="Back to Someday"
            onClick={onBack}
            className="grid size-12 shrink-0 place-items-center rounded-full"
          >
            <ChevronLeft className="size-6" />
          </button>
        )}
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
            className={cn(
              'min-w-0 flex-1 bg-surface-high font-display font-extrabold outline-none',
              phone ? 'mr-2 h-12 rounded-2xl px-3 text-[24px]' : 'rounded-md px-1 text-[16px]',
            )}
          />
        ) : (
          <h3
            onClick={() => matchMedia('(hover: none)').matches && setMenu(true)}
            onDoubleClick={() => setEditing(true)}
            className={cn('min-w-0 flex-1 truncate font-display font-extrabold', phone ? 'text-[26px] leading-12' : 'text-[16px]')}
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
            ...tabs.filter((t) => t.id !== list.tab_id).map((t) => ({ label: `Move to ${t.name}`, onSelect: () => void moveTo(t) })),
            { label: 'Delete list', onSelect: () => void remove(), danger: true },
          ]}
        >
          <span className={cn('relative', phone ? 'flex items-center' : 'grid h-7 min-w-7 place-items-center')}>
            <span
              className={cn(
                'font-semibold text-text-muted',
                phone ? 'text-[15px] tabular-nums' : 'text-[12.5px] transition-opacity group-focus-within:opacity-0 group-hover:opacity-0',
                menu && !phone && 'opacity-0',
              )}
            >
              {list.view.count || ''}
            </span>
            <button
              type="button"
              aria-label={`${list.name} menu`}
              onClick={() => setMenu((m) => !m)}
              className={cn(
                'grid place-items-center rounded-full',
                phone
                  ? 'size-12'
                  : 'absolute inset-0 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-surface-highest focus:opacity-100',
                menu && 'opacity-100',
              )}
            >
              <MoreVertical className={phone ? 'size-6' : 'size-4'} />
            </button>
          </span>
        </Menu>
      </header>
      <div className={cn('min-h-0 flex-1 overflow-y-auto px-2 pt-0.75', phone ? 'flex flex-col pb-40' : 'scroll-fade pb-4.5')}>
        {phone && empty && <EmptyDay words="Room for an idea" />}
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
