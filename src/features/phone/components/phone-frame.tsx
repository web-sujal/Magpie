'use client'

import type { ReactNode } from 'react'
import LiquidGlass from '@/components/shared/liquid-glass'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI } from '@/features/shell/store'
import { usePathname } from 'next/navigation'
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

  const add = () => {
    const list = useUI.getState().phoneList
    set({ adding: path.startsWith('/someday') && list ? { listId: list } : { day: start ?? today }, selection: null })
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
      {/* Each page fades up as it opens. */}
      <div key={path} className="flex min-h-0 flex-1 animate-[rise_0.4s_var(--ease-spring)] flex-col">
        {children}
      </div>
      {selection ? <TaskToolbar /> : <Dock onAdd={add} />}
      <Composer />
      <LiquidGlass target={selection ? '#toolbar' : '#dock'} />
    </div>
  )
}

export default PhoneFrame
