'use client'

import { useUI } from '@/features/shell/store'
import { useToast } from '@/features/shell/toast'
import { cn } from '@/lib/cn'

const ToastHost = () => {
  const toast = useToast((s) => s.toast)
  const hide = useToast((s) => s.hide)
  const composing = useUI((s) => s.adding !== null)
  if (!toast) return null
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'fixed left-1/2 z-50 flex min-h-13 -translate-x-1/2 animate-rise items-center gap-4 rounded-full bg-text py-2 pl-5 text-[14px] font-semibold whitespace-nowrap text-bg shadow-xl',
        toast.action ? 'pr-2' : 'pr-5',
        // Above the phone's composer, which stays open for the next task.
        composing ? 'bottom-44' : 'bottom-6',
      )}
    >
      {toast.message}
      {toast.action && (
        <button
          type="button"
          onClick={() => {
            toast.action!.run()
            hide()
          }}
          className="h-9 rounded-full bg-primary-container px-4 font-bold text-on-primary-container"
        >
          {toast.action.label}
        </button>
      )}
    </div>
  )
}

export default ToastHost
