import { Star } from '@/components/icons'
import { cn } from '@/lib/cn'

/** A soft blob with a star and a few words. It wakes up (colour and a slow wobble) while a task is dragged over. */
const EmptyDay = ({ active = false, words = 'A quiet day', hint }: { active?: boolean; words?: string; hint?: string }) => (
  <div className="pointer-events-none flex flex-1 flex-col items-center justify-center gap-2 py-8 text-text-muted">
    <span
      aria-hidden
      className={cn(
        'grid size-19 animate-wobble place-items-center rounded-[62%_38%_46%_54%/55%_55%_45%_45%] transition-colors duration-150',
        active ? 'bg-primary-container text-on-primary-container' : 'bg-surface text-outline [animation-play-state:paused]',
      )}
    >
      <Star className="size-8" fill />
    </span>
    <p className="font-display text-[16px] font-bold">{words}</p>
    {hint && <p className="max-w-[26ch] text-center text-[14px] leading-snug font-medium text-balance">{hint}</p>}
  </div>
)

export default EmptyDay
