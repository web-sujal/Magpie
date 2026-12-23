'use client'

import { useRef } from 'react'
import { useUI } from '@/features/shell/store'
import { useToast } from '@/features/shell/toast'
import { cn } from '@/lib/cn'

const ToastHost = () => {
  const toast = useToast((s) => s.toast)
  const hide = useToast((s) => s.hide)
  const sheet = useUI((s) => !!(s.adding || s.details || s.calendarOpen || s.commandOpen))
  const finger = useRef<{ x: number; y: number } | null>(null)
  if (!toast) return null
  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      // Swiped away, like Android's own.
      onTouchStart={(e) => (finger.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchMove={(e) => {
        if (!finger.current) return
        const { clientX, clientY } = e.touches[0]
        if (Math.hypot(clientX - finger.current.x, clientY - finger.current.y) < 28) return
        finger.current = null
        hide()
      }}
      className={cn(
        'fixed left-1/2 z-[60] flex min-h-13 max-w-[calc(100vw-1.5rem)] -translate-x-1/2 animate-rise touch-none items-center gap-4 rounded-full bg-text py-2 pl-5 text-[14px] font-semibold whitespace-nowrap text-bg shadow-xl',
        toast.action ? 'pr-2' : 'pr-5',
        // On the phone, clear of what the thumb needs next: above the dock, or at the top while a sheet is open.
        'bottom-6',
        sheet
          ? 'phone:top-[max(16px,env(safe-area-inset-top))] phone:bottom-auto'
          : 'phone:bottom-[calc(92px+env(safe-area-inset-bottom))]',
      )}
    >
      <span className="min-w-0 truncate">{toast.message}</span>
      {toast.action && (
        <button
          type="button"
          onClick={() => {
            toast.action!.run()
            hide()
          }}
          className="h-9 shrink-0 rounded-full bg-primary-container px-4 font-bold text-on-primary-container phone:h-11"
        >
          {toast.action.label}
        </button>
      )}
    </div>
  )
}

export default ToastHost
