'use client'

import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus, Search } from '@/components/icons'
import { useEffect, useState } from 'react'
import DragLayer from '@/features/tasks/components/drag-layer'
import type { ArrangeData } from '@/features/tasks/hooks/drop'
import { useDroppedOrder, useJustLeft } from '@/features/tasks/hooks/useDroppedOrder'
import { ROW_GAP, useMakesRoom } from '@/features/tasks/hooks/useMakesRoom'
import { useReorderGlide } from '@/features/tasks/hooks/useReorderGlide'
import ListCard from '@/features/someday/components/list-card'
import { listKey, tabKey, useArrange } from '@/features/someday/hooks/useArrange'
import { useSomeday } from '@/features/someday/hooks/useSomeday'
import { useSomedayActions } from '@/features/someday/hooks/useSomedayActions'
import { useUI } from '@/features/shell/store'
import MenuRows from '@/components/shared/menu-rows'
import { useBackLayer } from '../hooks/useBackLayer'
import { cn } from '@/lib/cn'
import BottomSheet from './bottom-sheet'
import { useSomedayIndex, type IndexList, type IndexTab } from '../hooks/useSomedayIndex'

const ROW = 'flex w-full items-center gap-3 rounded-[6px] bg-surface-low px-4.5 text-left transition-morph active:rounded-[22px]'

/** Big list names grouped by tab, with quiet counts. Tap a list to open it full screen; hold it to drag it, also to another tab. */
const SomedayIndex = () => {
  const index = useSomedayIndex()
  const actions = useSomedayActions()
  const set = useUI((s) => s.set)
  const open = useUI((s) => s.phoneList)
  const [renaming, setRenaming] = useState<string | null>(null)

  const [choosing, setChoosing] = useState(false)
  const { landList } = useArrange(index ?? [])

  const create = async (tabId: string) => {
    const id = await actions.addList(tabId, 'New list')
    setRenaming(id)
    set({ phoneList: id })
  }

  useEffect(() => actions.ensureFirst(), [actions])

  const tab = index?.find((t) => t.lists.some((l) => l.id === open))
  // Deleted here or on another device: back to the index. One just made is not in the index yet, so it must have been seen.
  const [seen, setSeen] = useState<string | null>(null)
  if (tab && seen !== open) setSeen(open)
  const gone = open !== null && index !== undefined && !tab && seen === open
  useEffect(() => {
    if (gone) set({ phoneList: null })
  }, [gone, set])

  if (open && tab)
    return (
      <OpenList
        key={open}
        tab={tab.id}
        id={open}
        renaming={renaming === open}
        onRenamed={() => setRenaming(null)}
        onBack={() => set({ phoneList: null, selection: null })}
      />
    )

  return (
    <DragLayer>
      <div className="flex min-h-0 flex-1 animate-rise flex-col">
        <header className="flex items-center gap-2 px-4.5 pt-[max(12px,env(safe-area-inset-top))] pb-3">
          <h1 className="font-display text-[28px] leading-none font-extrabold tracking-tight">Someday</h1>
          <button
            type="button"
            disabled={!index?.length}
            onClick={() => (index!.length > 1 ? setChoosing(true) : void create(index![0].id))}
            className="ml-auto flex h-12 items-center gap-1.5 rounded-[24px] bg-secondary-container pr-4.5 pl-3.5 text-[14px] font-bold text-on-secondary-container transition-morph active:rounded-[14px]"
          >
            <Plus className="size-5" /> New list
          </button>
          <button
            type="button"
            aria-label="Search"
            onClick={() => set({ commandOpen: true, commandMode: 'run' })}
            className="grid size-12 place-items-center rounded-[24px] bg-secondary-container text-on-secondary-container transition-morph active:rounded-[14px]"
          >
            <Search className="size-5.5" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-40">
          {index?.map((tab) => (
            <section key={tab.id} className="mb-6">
              <h2 className="mb-2 px-4.5 text-[14px] font-bold text-text-muted">{tab.name}</h2>
              <TabGroup tab={tab} land={landList} onOpen={(id) => set({ phoneList: id })} onNew={() => void create(tab.id)} />
            </section>
          ))}
        </div>
      </div>
      {choosing && (
        <BottomSheet label="New list in" onClose={() => setChoosing(false)}>
          {(dismiss) => (
            <div className="flex min-h-0 flex-col px-3">
              <h1 className="px-3.5 pt-1 pb-3 font-display text-[22px] font-extrabold tracking-tight">New list in</h1>
              <MenuRows
                items={(index ?? []).map((t) => ({ label: t.name, onSelect: () => dismiss(() => void create(t.id)) }))}
                onClose={() => undefined}
                find="Find a tab"
              />
            </div>
          )}
        </BottomSheet>
      )}
    </DragLayer>
  )
}

type GroupProps = {
  tab: IndexTab
  land: (list: IndexList) => ArrangeData['land']
  onOpen: (id: string) => void
  onNew: () => void
}

/** A tab's lists as one connected group. Below them, or in an empty one, a list held over it goes to the end. */
const TabGroup = ({ tab, land, onOpen, onNew }: GroupProps) => {
  const data: ArrangeData = { kind: 'tab', id: tab.id, index: 0 }
  const { setNodeRef, over, active } = useDroppable({ id: tabKey(tab.id), data })
  const stored = tab.lists.map((l) => listKey(l.id))
  const stamp = tab.lists.map((l) => `${l.id}@${l.updated_at}`).join()
  const { ids, gap, here } = useDroppedOrder(stored, stored.length, tabKey(tab.id), stamp)
  const rows = useReorderGlide(ids, stamp + ids.join(), here)
  const target = over?.data.current as ArrangeData | undefined
  const from = (active?.data.current as ArrangeData | undefined)?.tab
  const into = !!target && from !== tab.id && (target.kind === 'tab' ? target.id : target.tab) === tab.id
  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex flex-col gap-0.5 rounded-list outline-2 transition-[outline-color] duration-120',
        into ? 'outline-primary' : 'outline-transparent',
      )}
    >
      <SortableContext id={tabKey(tab.id)} items={ids} strategy={verticalListSortingStrategy}>
        <div ref={rows} className="flex flex-col gap-0.5 empty:hidden">
          {ids.map((id, i) => (
            <ListRow
              key={id}
              list={tab.lists[stored.indexOf(id)]}
              index={i}
              pushed={gap && i >= gap.at ? gap.height + ROW_GAP : 0}
              land={land}
              onOpen={onOpen}
            />
          ))}
        </div>
      </SortableContext>
      <button
        type="button"
        onClick={onNew}
        className={cn(ROW, 'h-14 rounded-b-list text-[15px] font-bold text-text-muted', !ids.length && 'rounded-t-list')}
      >
        <Plus className="size-5.5" /> New list
      </button>
    </div>
  )
}

type RowProps = { list: IndexList; index: number; pushed: number } & Pick<GroupProps, 'land' | 'onOpen'>

const ListRow = ({ list, index, pushed, land, onOpen }: RowProps) => {
  const name = <span className="min-w-0 flex-1 truncate font-display text-[24px] leading-tight font-extrabold">{list.name}</span>
  const count = <span className="text-[15px] font-semibold text-text-muted tabular-nums">{list.count || ''}</span>
  const data: ArrangeData = {
    kind: 'list',
    id: list.id,
    index,
    tab: list.tab_id,
    land: land(list),
    still: () => onOpen(list.id),
    lifted: () => (
      <div className="flex h-full scale-102 animate-lift items-center gap-3 rounded-[22px] bg-surface-high px-4.5 shadow-[0_14px_30px_-10px_rgb(40_20_10/0.38)]">
        {name} {count}
      </div>
    ),
  }
  const { ref, style, listeners, isDragging } = useMakesRoom({ id: listKey(list.id), data, disabled: false, pushed })
  const left = useJustLeft(listKey(list.id), list.tab_id)
  return (
    <div ref={ref} style={style} className={cn('group/row', (isDragging || left) && 'opacity-0')} {...listeners}>
      <button
        type="button"
        data-pick
        onClick={() => onOpen(list.id)}
        onContextMenu={(e) => e.preventDefault()}
        className={cn(ROW, 'min-h-17 select-none group-first/row:rounded-t-list')}
      >
        {name}
        {count}
      </button>
    </div>
  )
}

type ListProps = { tab: string; id: string; renaming: boolean; onRenamed: () => void; onBack: () => void }

const OpenList = ({ tab, id, renaming, onRenamed, onBack }: ListProps) => {
  const view = useSomeday(tab)
  useBackLayer(true, onBack)
  const list = view?.lists.find((l) => l.id === id)
  return (
    <DragLayer>
      <div className="flex min-h-0 flex-1 animate-slide-r flex-col px-2.5 pt-[max(10px,env(safe-area-inset-top))]">
        {view && list && (
          <ListCard list={list} tabs={view.tabs} order={0} renaming={renaming} onRenamed={onRenamed} onBack={onBack} phone />
        )}
      </div>
    </DragLayer>
  )
}

export default SomedayIndex
