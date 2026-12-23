'use client'

import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { useUI } from '@/features/shell/store'
import { useToast } from '@/features/shell/toast'
import { cn } from '@/lib/cn'
import { SPRING } from '@/lib/motion'

/** Thrown this far (px), or this fast (px per s), a message goes. */
const FAR = 40
const FAST = 300

const ToastHost = () => {
  const toast = useToast((s) => s.toast)
  const hide = useToast((s) => s.hide)
  const sheet = useUI((s) => !!(s.adding || s.details || s.calendarOpen || s.commandOpen))
  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {toast && (
          <motion.div
            // It has another place while a sheet is open: it leaves the one and appears in the other.
            key={`${toast.id}${sheet}`}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={SPRING}
            // Swiped away, like Android's own. A short pull springs back.
            drag
            dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
            dragElastic={1}
            onDragEnd={(_, { offset, velocity }) => {
              if (Math.hypot(offset.x, offset.y) > FAR || Math.hypot(velocity.x, velocity.y) > FAST) hide()
            }}
            className={cn(
              'fixed left-1/2 z-[60] flex min-h-13 max-w-[calc(100vw-1.5rem)] -translate-x-1/2 touch-none items-center gap-4 rounded-full bg-text py-2 pl-5 text-[14px] font-semibold whitespace-nowrap text-bg shadow-xl',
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
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  )
}

export default ToastHost
