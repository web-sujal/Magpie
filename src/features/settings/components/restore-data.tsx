'use client'

import { useRef, useState } from 'react'
import Dialog from '@/components/shared/dialog'
import { db, undo } from '@/data'
import { parseBackup, type Backup } from '@/data/backup'
import { restoreBackup } from '@/data/commands/restore'
import { rollover } from '@/data/commands/rollover'
import { useToday } from '@/features/shell/hooks/useToday'
import { useToast } from '@/features/shell/toast'

const count = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'}`

/** Bring back a file from "Download everything". Only what is missing comes back, so it says that first. */
const RestoreData = () => {
  const [backup, setBackup] = useState<Backup | null>(null)
  const [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const today = useToday()
  const show = useToast((s) => s.show)
  const close = () => setBackup(null)

  const read = async (chosen: File) => {
    const found = parseBackup(await chosen.text())
    if (found) setBackup(found)
    else show({ message: 'That is not a Magpie backup.' })
  }

  const restore = async () => {
    if (!backup || busy) return
    setBusy(true)
    try {
      const tasks = await restoreBackup(db, backup, { undo })
      // Unfinished tasks from past days join today, as they do when the app opens.
      await rollover(db, today)
      show(
        tasks
          ? { message: `${count(tasks, 'task')} brought back`, action: { label: 'Undo', run: () => void undo.undo(db) } }
          : { message: 'Nothing was missing.' },
      )
    } catch (error) {
      console.error('Magpie: restore failed', error)
      show({ message: 'That did not work. Nothing was changed.' })
    }
    setBusy(false)
    close()
  }

  const tasks = backup?.tables.tasks.filter((t) => !t.deleted).length ?? 0
  const lists = backup?.tables.lists.filter((l) => !l.deleted).length ?? 0
  return (
    <>
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        aria-label="Backup file"
        className="hidden"
        onChange={(e) => {
          const chosen = e.target.files?.[0]
          e.target.value = ''
          if (chosen) void read(chosen)
        }}
      />
      <button
        type="button"
        onClick={() => file.current?.click()}
        className="h-11 rounded-full bg-surface-high px-5 text-[14px] font-bold hover:bg-surface-highest"
      >
        Restore from a file
      </button>
      <Dialog open={backup !== null} onClose={close} label="Restore from a file" className="max-w-md p-7">
        <h2 className="font-display text-[26px] leading-tight font-extrabold">Bring it back?</h2>
        <p className="mt-2 text-[15px] text-text-muted">
          This file has {count(tasks, 'task')} and {count(lists, 'list')}. Anything missing here comes back, including things you deleted
          since. What you have now stays as it is.
        </p>
        {backup && backup.unreadable > 0 && (
          <p className="mt-2 text-[15px] text-text-muted">
            {count(backup.unreadable, 'damaged entry').replace('entrys', 'entries')} will be left out.
          </p>
        )}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row">
          <button
            type="button"
            onClick={close}
            className="h-11 flex-1 shrink-0 rounded-full bg-surface-high px-5 text-[14px] font-bold max-sm:flex-none"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void restore()}
            className="h-11 flex-1 shrink-0 rounded-full bg-primary px-5 text-[14px] font-bold text-on-primary disabled:opacity-50 max-sm:flex-none"
          >
            Restore
          </button>
        </div>
      </Dialog>
    </>
  )
}

export default RestoreData
