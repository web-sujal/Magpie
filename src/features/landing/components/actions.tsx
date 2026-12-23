'use client'

import Link from 'next/link'
import { ArrowRight } from '@/components/icons'
import { cn } from '@/lib/cn'
import { useInstall } from '../hooks/useInstall'

const PILL =
  'inline-flex h-14 items-center justify-center gap-2 rounded-[28px] px-5 text-[16px] sm:px-7 sm:text-[17px] font-bold whitespace-nowrap transition-morph active:rounded-[16px] focus-visible:outline-current'

/** White, not the app's red: it stands on the icon's orange, where red would drown. */
export const StartButton = () => (
  <Link href="/" className={cn(PILL, 'bg-on-brand text-brand hover:rounded-[18px]')}>
    Start planning
    <ArrowRight className="size-5" />
  </Link>
)

/** The browser's own install question where there is one; otherwise down to the steps for each device. */
export const InstallButton = () => {
  const install = useInstall()
  const look = cn(PILL, 'hover:rounded-[18px] bg-black/18')
  return install ? (
    <button type="button" onClick={() => void install()} className={look}>
      Install the app
    </button>
  ) : (
    <a href="#install" className={look}>
      Install the app
    </a>
  )
}
