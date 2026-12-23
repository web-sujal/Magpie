'use client'

import { useSyncExternalStore } from 'react'
import { isTyping } from '@/features/keyboard/hooks/nav'

/** The keyboard takes at least this much of the page (px). A browser bar coming and going takes less. */
const KEYBOARD = 150

let full = { width: 0, height: 0 }

/** The page shrinks when the keyboard comes up (interactiveWidget in app/layout.tsx), so compare with its tallest. */
const read = () => {
  if (innerWidth !== full.width) full = { width: innerWidth, height: innerHeight }
  full.height = Math.max(full.height, innerHeight)
  return full.height - innerHeight > KEYBOARD && isTyping(document.activeElement)
}

const subscribe = (onChange: () => void) => {
  const events = ['focusin', 'focusout'] as const
  window.addEventListener('resize', onChange)
  events.forEach((e) => document.addEventListener(e, onChange))
  return () => {
    window.removeEventListener('resize', onChange)
    events.forEach((e) => document.removeEventListener(e, onChange))
  }
}

/** The on-screen keyboard is up. The dock steps aside for it, as Android's own bars do. */
export const useKeyboardOpen = () => useSyncExternalStore(subscribe, read, () => false)
