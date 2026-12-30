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

/** Several lines: a task each, or one task? Keeps the field focused. */
export const LinesChoice = ({ typed, className }: { typed: Typed; className: string }) => {
  if (!typed.lines) return null
  const { count, canJoin, split, setSplit } = typed.lines
  return (
    <span role="radiogroup" aria-label="Several lines" className="flex shrink-0 items-center gap-0.5">
      {[true, false].map((on) => (
        <button
          key={String(on)}
          type="button"
          role="radio"
          aria-checked={split === on}
          disabled={!on && !canJoin}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setSplit(on)}
          className={cn(
            'rounded-full font-bold whitespace-nowrap transition-morph active:scale-95 disabled:opacity-40',
            split === on ? 'bg-on-tertiary-container text-tertiary-container' : 'text-on-tertiary-container',
            className,
          )}
        >
          {on ? `${count} tasks` : 'One task'}
        </button>
      ))}
    </span>
  )
}

/** What will happen, in a few words, on the edge of the field. `className` places it. */
const TypedHint = ({ typed, className }: { typed: Typed; className: string }) =>
  (typed.hint || typed.unclear || typed.lines) && (
    <span
      className={cn(
        'absolute flex animate-pop items-center gap-1.5 rounded-full bg-tertiary-container px-2.5 py-1 text-[12px] leading-none font-bold text-on-tertiary-container',
        typed.unclear || typed.lines ? 'pr-1' : 'pointer-events-none',
        typed.lines && !typed.hint && !typed.unclear && 'pl-1',
        className,
      )}
    >
      {(typed.hint || typed.unclear) && (
        <span role="status" className="truncate">
          {typed.hint ?? 'Which one?'}
        </span>
      )}
      <LinesChoice typed={typed} className="px-2.5 py-1 [@media(hover:none)]:px-3 [@media(hover:none)]:py-2" />
      <HalfChoice typed={typed} className="px-2 py-1 [@media(hover:none)]:px-3 [@media(hover:none)]:py-2" />
    </span>
  )

export default TypedHint
