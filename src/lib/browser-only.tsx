'use client'

import { use, type ReactNode } from 'react'
import { browser } from 'react-dom'

/**
 * Magpie renders only in the browser: the screen reads IndexedDB, which the
 * server does not have. On the server this suspends, so the HTML is just the
 * Suspense fallback and there is nothing to mismatch on hydration.
 */
const BrowserOnly = ({ children }: { children: ReactNode }) => {
  use(browser('Magpie reads its data from IndexedDB on the device.'))
  return children
}

export default BrowserOnly
