'use client'

import Dialog from '@/components/shared/dialog'

type Props = { open: boolean; onKeep: () => void; onFresh: () => void }

/** After several days away, do not drop the whole pile on today. */
const WelcomeBack = ({ open, onKeep, onFresh }: Props) => (
  <Dialog open={open} onClose={onKeep} label="Welcome back" className="max-w-md p-7">
    <h2 className="font-display text-[26px] leading-tight font-extrabold">Good to see you.</h2>
    <p className="mt-2 text-[15px] text-text-muted">
      Want to start fresh? The tasks you left behind can wait in Someday, in a list called Later.
    </p>
    <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
      <button
        type="button"
        autoFocus
        onClick={onFresh}
        className="h-11 flex-1 rounded-full bg-primary px-5 text-[14px] font-bold text-on-primary"
      >
        Start fresh
      </button>
      <button type="button" onClick={onKeep} className="h-11 flex-1 rounded-full bg-surface-high px-5 text-[14px] font-bold">
        Keep them on today
      </button>
    </div>
  </Dialog>
)

export default WelcomeBack
