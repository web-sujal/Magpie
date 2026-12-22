'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

type Props = { open: boolean; onClose: () => void; label: string; children: ReactNode; className?: string; position?: 'center' | 'top' }

/** Modal over a blurred backdrop. It fades and pops in the same way in both positions. Escape and a click outside close it; focus returns afterwards. */
const Dialog = ({ open, onClose, label, children, className, position = 'center' }: Props) => {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const before = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey, true)
    requestAnimationFrame(() => {
      const box = panel.current
      ;(box?.querySelector<HTMLElement>('[data-autofocus]') ?? box?.querySelector<HTMLElement>('[autofocus],input,button'))?.focus()
    })
    return () => {
      window.removeEventListener('keydown', onKey, true)
      before?.focus?.()
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex animate-fade justify-center bg-scrim p-4 backdrop-blur-[7px]',
        position === 'top' ? 'items-start pt-[12vh]' : 'items-center',
      )}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cn('w-full animate-pop rounded-dialog bg-surface-low shadow-2xl', className)}
      >
        {children}
      </div>
    </div>
  )
}

export default Dialog
