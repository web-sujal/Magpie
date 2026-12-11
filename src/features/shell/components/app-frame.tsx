'use client'

import type { ReactNode } from 'react'
import CommandMenu from '@/features/command-menu/components/command-menu'
import ShortcutsDialog from '@/features/keyboard/components/shortcuts-dialog'
import { useShortcuts } from '@/features/keyboard/hooks/useShortcuts'
import Rail from './rail'

/** Desktop frame: rail on the left, the page filling the rest; global dialogs and shortcuts. */
const AppFrame = ({ children }: { children: ReactNode }) => {
  useShortcuts()
  return (
    <div className="flex h-dvh overflow-hidden">
      <Rail initial="M" />
      <main className="flex min-w-0 flex-1 flex-col gap-3 py-5 pr-5">{children}</main>
      <CommandMenu />
      <ShortcutsDialog />
    </div>
  )
}

export default AppFrame
