'use client'

import { useEffect, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { useBackLayer } from '../hooks/useBackLayer'
import { useSheet } from '../hooks/useSheet'
import SheetGrip from './sheet-grip'

type Props = {
  label: string
  onClose: () => void
  className?: string
  /** What is behind stays readable: for adding, where you want to see the task land. */
  clear?: boolean
  children: ReactNode | ((dismiss: (after?: () => void) => void) => ReactNode)
}

/** The phone's one kind of dialog. Closes by dragging, tapping outside, the grip, back or Escape, always downwards. */
const BottomSheet = ({ label, onClose, className, clear, children }: Props) => {
  const { ref, scrim, dismiss } = useSheet(true, onClose)
  useBackLayer(true, dismiss)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      dismiss()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [dismiss])

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end overflow-hidden"
      onMouseDown={(e) => e.target === e.currentTarget && dismiss()}
    >
      <div ref={scrim} className={cn('pointer-events-none absolute inset-0 bg-scrim', !clear && 'backdrop-blur-[5px]')} />
      <div
        ref={ref}
        data-sheet
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cn(
          'relative flex max-h-[88dvh] w-full flex-col self-center rounded-t-dialog bg-surface-low pt-6 pb-[max(16px,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-xl',
          className,
        )}
      >
        <SheetGrip onClose={() => dismiss()} />
        {typeof children === 'function' ? children(dismiss) : children}
      </div>
    </div>
  )
}

export default BottomSheet
