'use client'

import { Plus, Search } from '@/components/icons'
import { useEffect, useState } from 'react'
import DragLayer from '@/features/tasks/components/drag-layer'
import ListCard from '@/features/someday/components/list-card'
import { useSomeday } from '@/features/someday/hooks/useSomeday'
import { useSomedayActions } from '@/features/someday/hooks/useSomedayActions'
import { useUI } from '@/features/shell/store'
import { useBackLayer } from '../hooks/useBackLayer'
import { useSomedayIndex } from '../hooks/useSomedayIndex'

const ROW = 'flex w-full items-center gap-3 rounded-[6px] bg-surface-low px-4.5 text-left transition-morph active:rounded-[22px]'

/** Big list names grouped by tab, with quiet counts. Tap a list to open it full screen. */
const SomedayIndex = () => {
  const index = useSomedayIndex()
  const actions = useSomedayActions()
  const set = useUI((s) => s.set)
  const open = useUI((s) => s.phoneList)
  const [renaming, setRenaming] = useState<string | null>(null)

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
    <div className="flex min-h-0 flex-1 animate-rise flex-col">
      <header className="flex items-center gap-2 px-4.5 pt-[max(12px,env(safe-area-inset-top))] pb-3">
        <h1 className="font-display text-[28px] leading-none font-extrabold tracking-tight">Someday</h1>
        <button
          type="button"
          aria-label="Search"
          onClick={() => set({ commandOpen: true, commandMode: 'run' })}
          className="ml-auto grid size-12 place-items-center rounded-[24px] bg-secondary-container text-on-secondary-container transition-morph active:rounded-[14px]"
        >
          <Search className="size-5.5" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-40">
        {index?.map((tab) => (
          <section key={tab.id} className="mb-6">
            <h2 className="mb-2 px-4.5 text-[14px] font-bold text-text-muted">{tab.name}</h2>
            <div className="flex flex-col gap-0.5">
              {tab.lists.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  data-pick
                  onClick={() => set({ phoneList: l.id })}
                  className={`${ROW} min-h-17 first:rounded-t-list`}
                >
                  <span className="min-w-0 flex-1 truncate font-display text-[24px] leading-tight font-extrabold">{l.name}</span>
                  <span className="text-[15px] font-semibold text-text-muted tabular-nums">{l.count || ''}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={async () => {
                  const id = await actions.addList(tab.id, 'New list')
                  setRenaming(id)
                  set({ phoneList: id })
                }}
                className={`${ROW} h-14 rounded-b-list text-[15px] font-bold text-text-muted first:rounded-t-list`}
              >
                <Plus className="size-5.5" /> New list
              </button>
            </div>
          </section>
        ))}
      </div>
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
