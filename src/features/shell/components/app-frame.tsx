'use client'

import { useEffect, type ReactNode } from 'react'
import ToastHost from '@/components/shared/toast-host'
import WelcomeBack from '@/features/rollover/components/welcome-back'
import { useRollover } from '@/features/rollover/hooks/useRollover'
import JumpToDate from '@/features/days/components/jump-to-date'
import DetailsPanel from '@/features/details/components/details-panel'
import CommandMenu from '@/features/command-menu/components/command-menu'
import ShortcutsDialog from '@/features/keyboard/components/shortcuts-dialog'
import TaskToolbar from '@/features/keyboard/components/task-toolbar'
import { useShortcuts } from '@/features/keyboard/hooks/useShortcuts'
import { pullFirst, useSync } from '@/features/account/hooks/useSync'
import { useNotified } from '@/features/reminders/hooks/useNotified'
import { useNews } from '@/features/whats-new/hooks/useNews'
import { useShared } from '@/features/someday/hooks/useShared'
import { useKeepReminders } from '@/features/reminders/hooks/useReminders'
import LiquidGlass from '@/components/shared/liquid-glass'
import { useTheme } from '@/features/settings/hooks/useTheme'
import { useTapHaptics } from '@/features/phone/hooks/useTapHaptics'
import { cn } from '@/lib/cn'
import { paintStatusBar } from '@/lib/theme'
import { useServiceWorker } from '@/lib/service-worker'
import { usePersistedUI } from '../hooks/usePersistedUI'
import { useDimmed } from '../hooks/useDimmed'
import { useToday } from '../hooks/useToday'
import PhoneFrame from '@/features/phone/components/phone-frame'
import { usePhone } from '../hooks/useMedia'
import Rail from './rail'

/** Around every page, and it stays while pages change. Desktop: rail on the left, the page filling the rest. Phone: dock frame. Global dialogs and shortcuts either way. */
const AppFrame = ({ children }: { children: ReactNode }) => {
  useShortcuts()
  usePersistedUI()
  useServiceWorker()
  useSync()
  useKeepReminders()
  useNotified()
  useShared()
  useNews()
  const welcome = useRollover(useToday(), pullFirst)
  const phone = usePhone()
  const { choice } = useTheme()
  const dimmed = useDimmed()
  useEffect(() => paintStatusBar(choice, dimmed), [choice, dimmed])
  useTapHaptics()
  return (
    <>
      {phone ? (
        <PhoneFrame>{children}</PhoneFrame>
      ) : (
        <div
          className={cn('flex h-dvh overflow-hidden transition-[background-color] duration-180 ease-out', dimmed && 'dimmed bg-(--dim)')}
        >
          <Rail />
          <main className="flex min-w-0 flex-1 flex-col gap-3 py-5 pr-5">{children}</main>
          <TaskToolbar />
          <LiquidGlass target="#task-toolbar" />
        </div>
      )}
      <DetailsPanel />
      <CommandMenu />
      <JumpToDate />
      <ShortcutsDialog />
      <ToastHost />
      <WelcomeBack open={welcome.asking} onKeep={() => void welcome.keep()} onFresh={() => void welcome.startFresh()} />
    </>
  )
}

export default AppFrame
