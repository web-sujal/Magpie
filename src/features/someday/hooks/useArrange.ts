'use client'

import type { ArrangeData } from '@/features/tasks/hooks/drop'
import { useToast } from '@/features/shell/toast'
import { useSomedayActions } from './useSomedayActions'

type ListRef = { id: string; name: string; tab_id: string }
type TabRef = { id: string; name: string }

export const listKey = (id: string) => `arrange:list:${id}`
export const tabKey = (id: string) => `arrange:tab:${id}`

/** Moving lists and tabs, by drag or from the menu. A list that leaves its tab says where it went. */
export const useArrange = (tabs: readonly TabRef[]) => {
  const actions = useSomedayActions()
  const toast = useToast((s) => s.show)

  const moveTo = (list: ListRef, tab: TabRef, index?: number) => {
    void actions
      .moveList(list.id, tab.id, index)
      .then(() => toast({ message: `Moved “${list.name}” to ${tab.name}`, action: { label: 'Undo', run: () => void actions.undo() } }))
  }

  /** Dropped on a list: take its place. On a tab: go to its end. */
  const landList = (list: ListRef) => (over: ArrangeData) => {
    const id = over.kind === 'tab' ? over.id : over.tab
    const index = over.kind === 'tab' ? undefined : over.index
    const tab = tabs.find((t) => t.id === id)
    if (!tab) return false
    if (tab.id === list.tab_id) {
      void actions.moveList(list.id, tab.id, index)
      return false
    }
    moveTo(list, tab, index)
    return true
  }

  const landTab = (tab: TabRef) => (over: ArrangeData) => {
    void actions.moveTab(tab.id, over.index)
    return false
  }

  return { moveTo, landList, landTab }
}
