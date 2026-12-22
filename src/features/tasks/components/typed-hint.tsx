import { cn } from '@/lib/cn'
import type { Typed } from '../hooks/useTyped'

/** "at 5" could be either half of the day: pick one, or carry on typing. Keeps the field focused. */
export const HalfChoice = ({ typed, className }: { typed: Typed; className: string }) =>
  typed.unclear && (
    <span role="group" aria-label="Which half of the day?" className="flex shrink-0 items-center gap-1">
      {typed.unclear.choices.map(({ label, value }) => (
        <button
          key={label}
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => typed.set(value)}
          className={cn(
            'rounded-full bg-on-tertiary-container font-bold text-tertiary-container transition-morph active:scale-95',
            className,
          )}
        >
          {label}
        </button>
      ))}
    </span>
  )

/** What will happen, in a few words, on the edge of the field. `className` places it. */
const TypedHint = ({ typed, className }: { typed: Typed; className: string }) =>
  (typed.hint || typed.unclear) && (
    <span
      className={cn(
        'absolute flex animate-pop items-center gap-1.5 rounded-full bg-tertiary-container px-2.5 py-1 text-[12px] leading-none font-bold text-on-tertiary-container',
        typed.unclear ? 'pr-1' : 'pointer-events-none',
        className,
      )}
    >
      <span role="status" className="truncate">
        {typed.hint ?? 'Which one?'}
      </span>
      <HalfChoice typed={typed} className="px-2 py-1 [@media(hover:none)]:px-3 [@media(hover:none)]:py-2" />
    </span>
  )

export default TypedHint
