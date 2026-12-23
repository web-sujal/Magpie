'use client'

import { useEffect, useRef, useState } from 'react'

const LINES = ['Call mum tomorrow at 5pm', 'Water the plants every sunday', 'Dentist in 10 days at 10:30am']
const START_MS = 1100
const KEY_MS = 48
/** Long enough to read what was understood. */
const READ_MS = 1300
const REST_MS = 900

/** Types a few examples, once. Anything the visitor does in the field stops it for good. */
export const useTypingDemo = (type: (text: string) => void, enter: (text: string) => void) => {
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const latest = useRef({ type, enter })
  useEffect(() => {
    latest.current = { type, enter }
  })

  useEffect(() => {
    if (!playing) return
    let timer = 0
    const step = (line: number, at: number) => {
      const text = LINES[line]
      if (!text) return setPlaying(false)
      if (at <= text.length) {
        latest.current.type(text.slice(0, at))
        timer = window.setTimeout(step, at === text.length ? READ_MS : KEY_MS, line, at + 1)
      } else {
        latest.current.enter(text)
        timer = window.setTimeout(step, REST_MS, line + 1, 1)
      }
    }
    timer = window.setTimeout(step, START_MS, 0, 1)
    return () => window.clearTimeout(timer)
  }, [playing])

  return { playing, stop: () => setPlaying(false) }
}
