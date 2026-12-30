'use client'

import { useEffect, type ReactNode } from 'react'
import LiquidGlass from '@/components/shared/liquid-glass'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI } from '@/features/shell/store'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/cn'
import { useKeyboardOpen } from '../hooks/useKeyboardOpen'
import Composer from './composer'
import Dock from './dock'
import TaskToolbar from './task-toolbar'

/** Phone frame: the page, then the dock (or the task toolbar while a task is selected) floating over it. */
const PhoneFrame = ({ children }: { children: ReactNode }) => {
  const selection = useUI((s) => s.selection)
  const set = useUI((s) => s.set)
  const start = useUI((s) => s.start)
  const today = useToday()
  const path = usePathname()
  const typing = useKeyboardOpen()
  // Pages you step into and back out of have no dock.
  const bars = !['/settings', '/whats-new'].includes(path)

  // Only once its page is here: the selection is a step for the back button, and it belongs on top of that page.
  const found = useUI((s) => s.found)
  useEffect(() => {
    if (found && path === ('day' in found.place ? '/' : '/someday')) set({ selection: found, found: null })
  }, [found, path, set])

  const add = () => {
    const list = useUI.getState().phoneList
    set({ adding: path.startsWith('/someday') && list ? { listId: list } : { day: start ?? today }, below: null, selection: null })
  }

  return (
    <div
      className="flex h-dvh flex-col overflow-hidden"
      onClick={(e) => {
        // Tapping empty space brings the dock back.
        if (selection && !(e.target as HTMLElement).closest('[data-key],[role=toolbar],[role=dialog],button,input,a'))
          set({ selection: null, editing: null })
      }}
    >
      {children}
      {bars && (
        <div
          className={cn(
            'pointer-events-none fixed inset-x-0 bottom-0 z-30 pb-[calc(14px+env(safe-area-inset-bottom))]',
            // Hidden, not removed: the toolbar keeps its place in the back button's layers.
            typing && 'hidden',
          )}
        >
          {selection ? <TaskToolbar /> : <Dock onAdd={add} />}
        </div>
      )}
      <Composer />
      <LiquidGlass target={selection ? '#toolbar' : '#dock'} />
    </div>
  )
}

export default PhoneFrame
