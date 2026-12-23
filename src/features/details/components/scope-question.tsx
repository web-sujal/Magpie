import { cn } from '@/lib/cn'

type Props = { question: string; onOne: () => void; onLater: () => void; className?: string }

/** A change to one day of a repeat: keep it there, or give it to later ones too? */
const ScopeQuestion = ({ question, onOne, onLater, className }: Props) => (
  <div
    role="group"
    aria-label={question}
    className={cn(
      'flex flex-wrap items-center gap-2 rounded-2xl bg-secondary-container p-3 text-on-secondary-container phone:rounded-[24px]',
      className,
    )}
  >
    <span className="flex-1 text-[14px] font-semibold phone:basis-full phone:px-1 phone:text-[15px]">{question}</span>
    <button
      type="button"
      onClick={onOne}
      className="h-9 rounded-full bg-bg px-3.5 text-[13px] font-bold text-text phone:h-12 phone:flex-1 phone:px-2"
    >
      Just this one
    </button>
    <button
      type="button"
      onClick={onLater}
      className="h-9 rounded-full bg-secondary px-3.5 text-[13px] font-bold text-on-secondary phone:h-12 phone:flex-1 phone:px-2"
    >
      This and later ones
    </button>
  </div>
)

export default ScopeQuestion
