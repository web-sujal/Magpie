'use client'

import { Maximize2, Minus, PanelBottom, Plus } from '@/components/icons'
import { useEffect, useState } from 'react'
import { LIMITS } from '@/domain/tasks/types'
import ButtonGroup from '@/components/shared/button-group'
import Menu from '@/components/shared/menu'
import { useUI, type SomedaySize } from '@/features/shell/store'
import { useToast } from '@/features/shell/toast'
import { cn } from '@/lib/cn'
import { useSomeday } from '../hooks/useSomeday'
import { useSomedaySize } from '../hooks/useSomedaySize'
import { useSomedayActions } from '../hooks/useSomedayActions'
import ListCard from './list-card'
import RenameField from './rename-field'

const SIZES: { key: SomedaySize; title: string; icon: typeof Minus }[] = [
  { key: 'hidden', title: 'Hide Someday', icon: Minus },
  { key: 'half', title: 'Half size', icon: PanelBottom },
  { key: 'full', title: 'Full size', icon: Maximize2 },
]

/** Someday: tabs holding lists. Half, full or hidden by button, S, or dragging the top edge. */
const SomedayPanel = ({ onDragEdge }: { onDragEdge?: (e: React.PointerEvent) => void }) => {
  const [size, setSize] = useSomedaySize()
  const lastTab = useUI((s) => s.lastTab)
  const set = useUI((s) => s.set)
  const view = useSomeday(lastTab)
  const actions = useSomedayActions()
  const toast = useToast((s) => s.show)
  const [renamingTab, setRenamingTab] = useState<string | null>(null)
  const [tabMenu, setTabMenu] = useState<string | null>(null)
  const [newList, setNewList] = useState<string | null>(null)

  // Someday is never an empty void: make a first tab and list (once, even if effects run twice).
  useEffect(() => {
    if (view && view.tabs.length === 0) actions.ensureFirst()
  }, [view, actions])

  // The header's "New list" asks for one here, where the active tab is known.
  const newListRequested = useUI((s) => s.newListRequested)
  useEffect(() => {
    if (!newListRequested || !view?.activeTab) return
    set({ newListRequested: false })
    if (size === 'hidden') setSize('half')
    void actions.addList(view.activeTab, 'New list').then(setNewList)
  }, [newListRequested, view?.activeTab, size, setSize, actions, set])

  const removeTab = async (id: string, name: string) => {
    await actions.deleteTab(id)
    toast({ message: `Deleted “${name}”`, action: { label: 'Undo', run: () => void actions.undo() } })
  }

  return (
    <section
      aria-label="Someday"
      className={cn('relative flex min-h-0 flex-col rounded-someday bg-surface', size === 'hidden' ? 'flex-none' : 'flex-1')}
    >
      {onDragEdge && (
        <div
          onPointerDown={onDragEdge}
          className="absolute -top-2 left-1/2 z-10 flex h-4 w-24 -translate-x-1/2 cursor-row-resize items-center justify-center"
          aria-hidden
        >
          <span className="h-1 w-11 rounded-full bg-outline-faint" />
        </div>
      )}
      <header className="flex items-center gap-3 px-5 py-3">
        <h2 className="font-display text-[22px] font-extrabold">Someday</h2>
        <div className="flex min-w-0 items-center gap-1 overflow-x-auto" role="tablist">
          {view?.tabs.map((tab) =>
            renamingTab === tab.id ? (
              <RenameField
                key={tab.id}
                label="Tab name"
                initial={tab.name}
                max={LIMITS.tabName}
                onSave={(v) => {
                  setRenamingTab(null)
                  void actions.renameTab(tab.id, v)
                }}
                onCancel={() => setRenamingTab(null)}
                className="h-10 rounded-full bg-surface-high px-4 text-[14px] font-bold outline-none"
              />
            ) : (
              <Menu
                key={tab.id}
                open={tabMenu === tab.id}
                onClose={() => setTabMenu(null)}
                items={[
                  { label: 'Rename', onSelect: () => setRenamingTab(tab.id) },
                  { label: 'Delete tab', onSelect: () => void removeTab(tab.id, tab.name), danger: true },
                ]}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={view.activeTab === tab.id}
                  onClick={() => (view.activeTab === tab.id ? setTabMenu(tab.id) : set({ lastTab: tab.id }))}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    setTabMenu(tab.id)
                  }}
                  className={cn(
                    'flex h-10 shrink-0 items-center gap-2 px-4 text-[14px] font-bold transition-[border-radius,background-color] duration-250 ease-spring active:rounded-[10px] active:duration-350',
                    view.activeTab === tab.id
                      ? 'rounded-[20px] bg-primary text-on-primary'
                      : 'rounded-[14px] text-text-muted hover:bg-surface-high',
                  )}
                >
                  {tab.name}
                  <span className="text-[12px] font-semibold opacity-75">{tab.count}</span>
                </button>
              </Menu>
            ),
          )}
          <button
            type="button"
            aria-label="New tab"
            onClick={async () => {
              const id = await actions.addTab('New tab')
              set({ lastTab: id })
              setRenamingTab(id)
            }}
            className="grid size-10 shrink-0 place-items-center rounded-[20px] transition-[border-radius,background-color] duration-250 ease-spring hover:bg-surface-high active:rounded-[12px] active:duration-350"
          >
            <Plus className="size-4.5" />
          </button>
        </div>
        <div className="ml-auto">
          <ButtonGroup
            tone="secondary"
            items={SIZES.map(({ key, title, icon: Icon }) => ({
              key,
              title: `${title} (S)`,
              label: <Icon className="size-5" fill={size === key} />,
              active: size === key,
              onClick: () => setSize(key),
            }))}
          />
        </div>
      </header>

      {size !== 'hidden' && view && (
        <div className="flex min-h-0 flex-1 animate-rise gap-3 overflow-x-auto px-3 pb-3">
          {view.lists.map((list, i) => (
            <ListCard key={list.id} list={list} order={100 + i} renaming={newList === list.id} onRenamed={() => setNewList(null)} />
          ))}
          {view.activeTab && (
            <button
              type="button"
              onClick={async () => setNewList(await actions.addList(view.activeTab!, 'New list'))}
              className="flex h-full w-[150px] shrink-0 flex-col items-center justify-center gap-2 rounded-list text-[14px] font-semibold text-text-muted transition-[border-radius,background-color] duration-400 ease-spring hover:bg-surface-high hover:text-text active:rounded-[40px]"
            >
              <Plus className="size-5" /> New list
            </button>
          )}
        </div>
      )}
    </section>
  )
}

export default SomedayPanel
