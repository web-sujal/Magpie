import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** A quiet icon button at the end of a step or link row, shown on hover. */
const RowAction = ({
  label,
  title,
  onClick,
  children,
  className,
}: {
  label: string
  title: string
  onClick: () => void
  children: ReactNode
  className?: string
}) => (
  <button
    type="button"
    aria-label={label}
    title={title}
    onClick={onClick}
    className={cn(
      'grid size-9 place-items-center rounded-[12px] text-text-muted transition-morph hover:bg-current/[0.08] hover:text-text active:scale-90 phone:h-12 phone:w-11',
      className,
    )}
  >
    {children}
  </button>
)

export default RowAction
