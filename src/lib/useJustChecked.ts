import { useState } from 'react'

/**
 * True from the moment something is ticked until its animation ends. Never true for what was
 * already ticked when it appeared, so opening a day does not replay every tick.
 */
export const useJustChecked = (checked: boolean) => {
  const [was, setWas] = useState(checked)
  const [just, setJust] = useState(false)
  if (was !== checked) {
    setWas(checked)
    setJust(checked)
  }
  return [just, () => setJust(false)] as const
}
