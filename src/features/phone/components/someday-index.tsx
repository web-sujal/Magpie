'use client'

import { ChevronLeft, Plus, Search } from '@/components/icons'
import { useEffect, useState } from 'react'
import ListCard from '@/features/someday/components/list-card'
import { useSomeday } from '@/features/someday/hooks/useSomeday'
import { useSomedayActions } from '@/features/someday/hooks/useSomedayActions'
import { useUI } from '@/features/shell/store'
import { useBackLayer } from '../hooks/useBackLayer'
import { useSomedayIndex } from '../hooks/useSomedayIndex'

/** Big list names grouped by tab, with quiet counts. Tap a list to open it full screen. */
const SomedayIndex = () => {
  const index = useSomedayIndex()
  const actions = useSomedayActions()
  const set = useUI((s) => s.set)
  const [open, setOpen] = useState<{ tab: string; list: string } | null>(null)
  const [renaming, setRenaming] = useState<string | null>(null)

  useEffect(() => actions.ensureFirst(), [actions])

  if (open)
    return (
      <OpenList
        tab={open.tab}
        id={open.list}
        renaming={renaming === open.list}
        onRenamed={() => setRenaming(null)}
        onBack={() => setOpen(null)}
      />
    )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center gap-2 px-4.5 pt-[max(12px,env(safe-area-inset-top))] pb-3">
        <h1 className="font-display text-[28px] leading-none font-extrabold tracking-tight">Someday</h1>
        <button
          type="button"
          aria-label="Search"
          onClick={() => set({ commandOpen: true, commandMode: 'run' })}
          className="ml-auto grid size-12 place-items-center rounded-full bg-surface-high"
        >
          <Search className="size-5" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4.5 pb-40">
        {index?.map((tab) => (
          <section key={tab.id} className="mb-6">
            <h2 className="mb-1 text-[12px] font-bold tracking-[0.12em] text-text-muted uppercase">{tab.name}</h2>
            {tab.lists.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setOpen({ tab: tab.id, list: l.id })}
                className="flex w-full items-baseline gap-3 py-2 text-left"
              >
                <span className="min-w-0 flex-1 truncate font-display text-[26px] leading-tight font-extrabold">{l.name}</span>
                <span className="text-[14px] font-semibold text-text-muted">{l.count || ''}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={async () => {
                const id = await actions.addList(tab.id, 'New list')
                setRenaming(id)
                setOpen({ tab: tab.id, list: id })
              }}
              className="mt-1 flex h-12 items-center gap-2 text-[15px] font-bold text-text-muted"
            >
              <Plus className="size-5" /> New list
            </button>
          </section>
        ))}
      </div>
    </div>
  )
}

const OpenList = ({
  tab,
  id,
  renaming,
  onRenamed,
  onBack,
}: {
  tab: string
  id: string
  renaming: boolean
  onRenamed: () => void
  onBack: () => void
}) => {
  const view = useSomeday(tab)
  const set = useUI((s) => s.set)
  useBackLayer(true, onBack)
  useEffect(() => {
    set({ phoneList: id })
    return () => set({ phoneList: null })
  }, [id, set])
  const list = view?.lists.find((l) => l.id === id)
  useEffect(() => {
    if (view && !list) onBack()
  })
  return (
    <div className="flex min-h-0 flex-1 flex-col px-2.5 pt-[max(8px,env(safe-area-inset-top))]">
      <button
        type="button"
        onClick={onBack}
        className="mb-1 flex h-12 items-center gap-1 self-start rounded-full pr-4 pl-2 text-[15px] font-bold"
      >
        <ChevronLeft className="size-5" /> Someday
      </button>
      {list && <ListCard list={list} order={0} renaming={renaming} onRenamed={onRenamed} phone />}
    </div>
  )
}

export default SomedayIndex
