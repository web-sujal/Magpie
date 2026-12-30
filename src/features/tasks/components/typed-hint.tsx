import { CornerDownLeft } from '@/components/icons'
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

/** The phone's choice for several lines: a task each, or one task? The button then adds. Keeps the field focused. */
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

/** The same question where there is a keyboard: each answer shows its key, and a click adds right away. */
const LinesKeys = ({ typed, onAdd }: { typed: Typed; onAdd: (text: string | string[]) => void }) => {
  if (!typed.lines) return null
  const { count, canJoin } = typed.lines
  const answers = [
    { label: `${count} tasks`, ctrl: false, text: typed.toAdd, off: false },
    { label: 'One task', ctrl: true, text: typed.value, off: !canJoin },
  ]
  return (
    <span role="group" aria-label="Several lines" className="flex shrink-0 flex-wrap justify-end gap-0.5">
      {answers.map(({ label, ctrl, text, off }) => (
        <button
          key={label}
          type="button"
          disabled={off}
          title={ctrl ? 'Ctrl+Enter' : 'Enter'}
          aria-keyshortcuts={ctrl ? 'Control+Enter' : 'Enter'}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onAdd(text)}
          className={cn(
            'flex items-center gap-1.5 rounded-full py-1 pr-1 pl-2.5 font-bold whitespace-nowrap transition-morph active:scale-95 disabled:opacity-40 [@media(hover:none)]:px-3 [@media(hover:none)]:py-2',
            ctrl ? 'text-on-tertiary-container hover:bg-current/[0.08]' : 'bg-on-tertiary-container text-tertiary-container',
          )}
        >
          {label}
          <kbd className="flex h-4.5 items-center gap-0.5 rounded-full bg-current/[0.16] px-1.5 font-sans text-[11px] [@media(hover:none)]:hidden">
            {ctrl && 'Ctrl'}
            <CornerDownLeft className="size-3.5" />
          </kbd>
        </button>
      ))}
    </span>
  )
}

/** What will happen, in a few words, on the edge of the field. `className` places it. */
const TypedHint = ({ typed, onAdd, className }: { typed: Typed; onAdd?: (text: string | string[]) => void; className: string }) =>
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
      {onAdd && <LinesKeys typed={typed} onAdd={onAdd} />}
      <HalfChoice typed={typed} className="px-2 py-1 [@media(hover:none)]:px-3 [@media(hover:none)]:py-2" />
    </span>
  )

export default TypedHint
