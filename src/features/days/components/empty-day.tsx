import { Star } from '@/components/icons'
import { cn } from '@/lib/cn'

/** A soft blob with a star and "A quiet day". It wakes up (colour and a slow wobble) while a task is dragged over. */
const EmptyDay = ({ active = false }: { active?: boolean }) => (
  <div className="pointer-events-none flex flex-1 flex-col items-center justify-center gap-2 py-8 text-text-muted">
    <span
      aria-hidden
      className={cn(
        'grid size-19 animate-wobble place-items-center rounded-[62%_38%_46%_54%/55%_55%_45%_45%] transition-colors duration-300',
        active ? 'bg-primary-container text-on-primary-container' : 'bg-surface text-outline [animation-play-state:paused]',
      )}
    >
      <Star className="size-8" fill />
    </span>
    <p className="font-display text-[16px] font-bold">A quiet day</p>
  </div>
)

export default EmptyDay
