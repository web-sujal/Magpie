'use client'

import type { ReactNode } from 'react'
import Rail from './rail'

/** Desktop frame: rail on the left, the page filling the rest of the screen. */
const AppFrame = ({ children }: { children: ReactNode }) => (
  <div className="flex h-dvh overflow-hidden">
    <Rail initial="M" />
    <main className="flex min-w-0 flex-1 flex-col gap-3 py-5 pr-5">{children}</main>
  </div>
)

export default AppFrame
