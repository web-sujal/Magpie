'use client'

import { useState } from 'react'
import Dialog from '@/components/shared/dialog'
import { db, undo } from '@/data'
import { resetAll } from '@/data/commands/reset'
import { useToast } from '@/features/shell/toast'

/** Wipes every task and list. It reaches every device, so it asks first and still offers undo. */
const ResetData = () => {
  const [asking, setAsking] = useState(false)
  const show = useToast((s) => s.show)

  const reset = async () => {
    setAsking(false)
    await resetAll(db, { undo })
    show({ message: 'All cleared. A fresh start.', action: { label: 'Undo', run: () => void undo.undo(db) } })
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="h-11 rounded-full bg-surface-high px-5 text-[14px] font-bold text-primary hover:bg-surface-highest"
      >
        Reset all data
      </button>
      <Dialog open={asking} onClose={() => setAsking(false)} label="Reset all data" className="max-w-md p-7">
        <h2 className="font-display text-[26px] leading-tight font-extrabold">Start over?</h2>
        <p className="mt-2 text-[15px] text-text-muted">
          This clears every task, repeat and Someday list, on all your devices. Your name, photo and settings stay.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => setAsking(false)}
            className="h-11 flex-1 shrink-0 rounded-full bg-surface-high px-5 text-[14px] font-bold max-sm:flex-none"
          >
            Keep everything
          </button>
          <button
            type="button"
            onClick={() => void reset()}
            className="h-11 flex-1 shrink-0 rounded-full bg-primary px-5 text-[14px] font-bold text-on-primary max-sm:flex-none"
          >
            Reset all data
          </button>
        </div>
      </Dialog>
    </>
  )
}

export default ResetData
