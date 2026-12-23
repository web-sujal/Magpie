import { cn } from '@/lib/cn'

/** A day's big number and name, as at the top of a column in the planner. */
const DayHead = ({ date, name, sub, today }: { date: number; name: string; sub: string; today?: boolean }) => (
  <header className="flex items-center gap-3 px-2 pb-2">
    <span
      className={cn(
        'grid h-13.5 min-w-13.5 place-items-center font-display text-[40px] leading-none font-extrabold tracking-tight transition-[border-radius,background-color,color] duration-300',
        today ? 'rounded-[20px_20px_20px_6px] bg-primary px-1.5 text-on-primary' : 'rounded-[20px]',
      )}
    >
      {date}
    </span>
    <span className="flex flex-col gap-1">
      <span className={cn('text-[15px] leading-none font-bold', today && 'text-primary')}>{name}</span>
      <span className="text-[13px] leading-[1.1] font-medium text-text-muted">{sub}</span>
    </span>
  </header>
)

export default DayHead
