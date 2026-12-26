'use client'

import { useDndContext } from '@dnd-kit/core'
import { horizontalListSortingStrategy, SortableContext } from '@dnd-kit/sortable'
import { Maximize2, Minus, PanelBottom, Plus } from '@/components/icons'
import { useEffect, useState } from 'react'
import { LIMITS } from '@/domain/tasks/types'
import ButtonGroup from '@/components/shared/button-group'
import Menu from '@/components/shared/menu'
import { useUI, type SomedaySize } from '@/features/shell/store'
import { useToast } from '@/features/shell/toast'
import { useDroppedOrder } from '@/features/tasks/hooks/useDroppedOrder'
import { useReorderGlide } from '@/features/tasks/hooks/useReorderGlide'
import { cn } from '@/lib/cn'
import { useDockGlide } from '../hooks/useDockGlide'
import { useSomeday } from '../hooks/useSomeday'
import { useSomedaySize } from '../hooks/useSomedaySize'
import { useSomedayActions } from '../hooks/useSomedayActions'
import { listKey, tabKey, useArrange } from '../hooks/useArrange'
import ListCard from './list-card'
import { MovableList, MovableTab } from './movable'
import RenameField from './rename-field'

const SIZES: { key: SomedaySize; title: string; icon: typeof Minus }[] = [
  { key: 'hidden', title: 'Hide Someday', icon: Minus },
  { key: 'half', title: 'Half size', icon: PanelBottom },
  { key: 'full', title: 'Full size', icon: Maximize2 },
]

/** Tabs or lists in the order to show, also right after a drop, and gliding when that changes. */
const useRow = <T extends { id: string; updated_at: string }>(rows: readonly T[], key: (id: string) => string, box: string) => {
  const stored = rows.map((r) => key(r.id))
  const stamp = rows.map((r) => `${r.id}@${r.updated_at}`).join()
  const { ids, here } = useDroppedOrder(stored, stored.length, box, stamp)
  // Another tab's lists are not these ones moved.
  const ref = useReorderGlide(ids, ids.join(), here)
  return { ref, ids, rows: ids.map((id) => rows[stored.indexOf(id)]) }
}

/** Someday: tabs holding lists. Half, full or hidden by button, S, or dragging the top edge. */
const SomedayPanel = ({ onDragEdge, dragging = false }: { onDragEdge?: (e: React.PointerEvent) => void; dragging?: boolean }) => {
  const [size, setSize] = useSomedaySize()
  const panel = useDockGlide(size, dragging)
  const lastTab = useUI((s) => s.lastTab)
  const set = useUI((s) => s.set)
  const view = useSomeday(lastTab)
  const actions = useSomedayActions()
  const toast = useToast((s) => s.show)
  const [renamingTab, setRenamingTab] = useState<string | null>(null)
  const [tabMenu, setTabMenu] = useState<string | null>(null)
  const [newList, setNewList] = useState<string | null>(null)
  const { active: held } = useDndContext()
  const { landList, landTab } = useArrange(view?.tabs ?? [])
  const { ref: tabBar, ids: tabIds, rows: tabs } = useRow(view?.tabs ?? [], tabKey, 'tabs')
  const { ref: listRow, ids: listIds, rows: lists } = useRow(view?.lists ?? [], listKey, 'lists')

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
      ref={panel}
      aria-label="Someday"
      className={cn('recedes relative flex min-h-0 flex-col rounded-someday bg-surface', size === 'hidden' ? 'flex-none' : 'flex-1')}
    >
      {onDragEdge && (
        <div
          onPointerDown={onDragEdge}
          className="group/edge absolute -top-3 left-1/2 z-10 flex h-6 w-40 -translate-x-1/2 cursor-row-resize touch-none items-center justify-center"
          aria-hidden
        >
          <span
            className={cn(
              'h-1 w-11 rounded-full transition-[background-color,transform] duration-150 ease-out group-hover/edge:scale-x-125 group-hover/edge:bg-outline',
              dragging ? 'scale-x-125 bg-primary!' : 'bg-outline-faint',
            )}
          />
        </div>
      )}
      <header className="flex items-center gap-3 px-5 py-3">
        <h2 className="font-display text-[22px] font-extrabold">Someday</h2>
        <div ref={tabBar} className="flex min-w-0 items-center gap-1 overflow-x-auto" role="tablist">
          <SortableContext id="tabs" items={tabIds} strategy={horizontalListSortingStrategy}>
            {tabs.map((tab, i) =>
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
                <MovableTab key={tab.id} tab={tab} index={i} open={view?.activeTab === tab.id} land={landTab(tab)}>
                  {(into) => (
                    <Menu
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
                        aria-selected={view?.activeTab === tab.id}
                        onClick={() => (view?.activeTab === tab.id ? setTabMenu(tab.id) : set({ lastTab: tab.id }))}
                        onContextMenu={(e) => {
                          e.preventDefault()
                          if (!held) setTabMenu(tab.id)
                        }}
                        className={cn(
                          'flex h-10 shrink-0 items-center gap-2 px-4 text-[14px] font-bold transition-morph active:rounded-[10px]',
                          view?.activeTab === tab.id
                            ? 'rounded-[20px] bg-primary text-on-primary'
                            : 'rounded-[14px] text-text-muted hover:bg-surface-high',
                          into &&
                            'rounded-[20px] bg-primary-container text-on-primary-container outline-2 -outline-offset-2 outline-primary',
                        )}
                      >
                        {tab.name}
                        {tab.count > 0 && <span className="text-[12px] font-semibold opacity-75">{tab.count}</span>}
                      </button>
                    </Menu>
                  )}
                </MovableTab>
              ),
            )}
          </SortableContext>
          <button
            type="button"
            aria-label="New tab"
            onClick={async () => {
              const id = await actions.addTab('New tab')
              set({ lastTab: id })
              setRenamingTab(id)
            }}
            className="grid size-10 shrink-0 place-items-center rounded-[20px] transition-morph hover:bg-surface-high active:rounded-[12px]"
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
        <div key={view.activeTab} ref={listRow} className="flex min-h-0 flex-1 gap-3 overflow-x-auto px-3 pb-3">
          <SortableContext id="lists" items={listIds} strategy={horizontalListSortingStrategy}>
            {lists.map((list, i) => (
              <MovableList key={list.id} list={list} index={i} land={landList(list)}>
                {(grip) => (
                  <ListCard
                    list={list}
                    tabs={view.tabs}
                    order={100 + i}
                    renaming={newList === list.id}
                    onRenamed={() => setNewList(null)}
                    grip={grip}
                  />
                )}
              </MovableList>
            ))}
          </SortableContext>
          {view.activeTab && (
            <button
              type="button"
              onClick={async () => setNewList(await actions.addList(view.activeTab!, 'New list'))}
              className="flex h-full w-[180px] shrink-0 items-start gap-2 rounded-list px-4 pt-3.75 text-[14px] leading-6 font-semibold text-text-muted transition-morph hover:bg-surface-high hover:text-text active:scale-[0.98]"
            >
              <Plus className="mt-0.5 size-5" /> New list
            </button>
          )}
        </div>
      )}
    </section>
  )
}

export default SomedayPanel
