'use client'

import JellyRadio, { type JellyItem } from '@/components/react-bits/jelly-radio'
import { usePhone } from '@/features/shell/hooks/useMedia'

type Props = {
  label: string
  items: JellyItem[]
  /** null: nothing chosen. */
  value: string | null
  onChange: (value: string) => void
}

/** How a plain choice looks: quiet, and the main colour when picked. */
export const PLAIN = { className: 'bg-surface-high hover:bg-surface-highest', activeClassName: 'bg-primary text-on-primary' }

/**
 * One choice out of a few: the picked chip swells and nudges the others aside. On the phone they share the whole
 * width. The swell is small enough for five of them at 360px; it spills into the page's own margin, so the chips
 * still line up with what is above.
 */
const ChoiceChips = (props: Props) => {
  const phone = usePhone()
  return (
    <JellyRadio
      {...props}
      fill={phone}
      gap={phone ? 4 : 5}
      swell={phone ? 0.1 : 0.12}
      barge={phone ? 2 : 3}
      className={phone ? '-mx-2' : '-my-1 -ml-(--jr-pad-x)'}
      chipClassName={phone ? 'h-12 rounded-[24px] text-[13.5px]' : 'h-9 rounded-[18px] px-3.5 text-[13px]'}
    />
  )
}

export default ChoiceChips
