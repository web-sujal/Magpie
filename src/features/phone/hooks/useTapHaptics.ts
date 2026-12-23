'use client'

import { useEffect } from 'react'
import { haptic } from '@/lib/feedback'

/** Anything that picks, switches or unfolds. What also has a cue of its own (the week, a tick) plays that instead. */
const PICKS = '[role=switch],[role=radio],[role=menuitem],[aria-pressed],[aria-expanded],[data-pick],[data-key]'

/** A small tap under the finger for every choice, in one place, so no control is forgotten. Android only, like all vibration. */
export const useTapHaptics = () => {
  useEffect(() => {
    // Capture: before the control's own handler, so its own cue comes later and wins.
    const onClick = (e: MouseEvent) => (e.target as Element).closest?.(PICKS) && haptic('tap')
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])
}
