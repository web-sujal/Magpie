'use client'

import Dialog from '@/components/shared/dialog'
import { useUI } from '@/features/shell/store'

const ROWS: [string[], string][] = [
  [['H', 'J', 'K', 'L'], 'Move selection'],
  [['⇧J', '⇧K'], 'Move task down / up'],
  [['⇧H', '⇧L'], 'Send to previous / next day'],
  [['X'], 'Complete'],
  [['E'], 'Edit'],
  [['N'], 'New task, below the selected one'],
  [['⇧', 'Enter'], 'New line'],
  [['Ctrl', 'Enter'], 'Several lines as one task'],
  [['D'], 'Details'],
  [['R'], 'Repeat'],
  [['M'], 'Move to…'],
  [['C'], 'Highlight'],
  [['Space'], 'Fold a heading'],
  [['Del'], 'Delete'],
  [['Ctrl', 'Z'], 'Undo'],
  [['T'], 'Today'],
  [['1', '3', '5'], 'Days shown'],
  [['S'], 'Someday size'],
  [['Ctrl', 'K'], 'Command menu'],
  [['G', 'D/S/I'], 'Go to Days / Someday / Check-in'],
  [['G', 'C'], 'Jump to a date'],
  [['G', ','], 'Settings'],
  [['Esc'], 'Cancel or close'],
]

const Key = ({ k }: { k: string }) => (
  <kbd className="grid h-7 min-w-7 place-items-center rounded-lg bg-surface-highest px-1.5 font-sans text-[12px] font-bold">{k}</kbd>
)

const ShortcutsDialog = () => {
  const open = useUI((s) => s.helpOpen)
  const set = useUI((s) => s.set)
  const close = () => set({ helpOpen: false })

  return (
    <Dialog open={open} onClose={close} label="Keyboard shortcuts" className="max-w-2xl p-7">
      <h2 className="font-display text-[26px] font-extrabold">Keyboard shortcuts</h2>
      <div className="mt-5 grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
        {ROWS.map(([keys, label]) => (
          <div key={label} className="flex items-center justify-between gap-3 text-[14px] font-medium">
            <span>{label}</span>
            <span className="flex gap-1">
              {keys.map((k) => (
                <Key key={k} k={k} />
              ))}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-5 text-[13px] text-text-muted">Single keys never fire while you type.</p>
      <div className="mt-5 flex justify-end">
        <button type="button" autoFocus onClick={close} className="h-11 rounded-full bg-primary px-6 text-[14px] font-bold text-on-primary">
          Got it
        </button>
      </div>
    </Dialog>
  )
}

export default ShortcutsDialog
