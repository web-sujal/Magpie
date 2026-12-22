'use client'

import { useToast } from '@/features/shell/toast'

const ToastHost = () => {
  const toast = useToast((s) => s.toast)
  const hide = useToast((s) => s.hide)
  if (!toast) return null
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 animate-rise items-center gap-4 rounded-full bg-text py-2 pr-2 pl-5 text-[14px] font-semibold text-bg shadow-xl"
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
