import type { ReactNode } from 'react'

/** A quiet icon button at the end of a step or link row, shown on hover. */
const RowAction = ({ label, title, onClick, children }: { label: string; title: string; onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    aria-label={label}
    title={title}
    onClick={onClick}
    className="grid size-9 place-items-center rounded-[12px] text-text-muted transition-morph hover:bg-current/[0.08] hover:text-text active:scale-90"
  >
    {children}
  </button>
)

export default RowAction
