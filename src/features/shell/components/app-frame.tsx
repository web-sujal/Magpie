'use client'

import type { ReactNode } from 'react'
import ToastHost from '@/components/shared/toast-host'
import WelcomeBack from '@/features/rollover/components/welcome-back'
import { useRollover } from '@/features/rollover/hooks/useRollover'
import DetailsPanel from '@/features/details/components/details-panel'
import CommandMenu from '@/features/command-menu/components/command-menu'
import ShortcutsDialog from '@/features/keyboard/components/shortcuts-dialog'
import { useShortcuts } from '@/features/keyboard/hooks/useShortcuts'
import { usePersistedUI } from '../hooks/usePersistedUI'
import { useToday } from '../hooks/useToday'
import Rail from './rail'

/** Desktop frame: rail on the left, the page filling the rest; global dialogs and shortcuts. */
const AppFrame = ({ children }: { children: ReactNode }) => {
  useShortcuts()
  usePersistedUI()
  const welcome = useRollover(useToday())
  return (
    <div className="flex h-dvh overflow-hidden">
      <Rail initial="M" />
      <main className="flex min-w-0 flex-1 flex-col gap-3 py-5 pr-5">{children}</main>
      <DetailsPanel />
      <CommandMenu />
      <ShortcutsDialog />
      <ToastHost />
      <WelcomeBack open={welcome.asking} onKeep={() => void welcome.keep()} onFresh={() => void welcome.startFresh()} />
    </div>
  )
}

export default AppFrame
