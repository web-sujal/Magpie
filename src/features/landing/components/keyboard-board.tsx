import { Bell, Check, Link2, Search } from '@/components/icons'
import { HIGHLIGHT_CLASS } from '@/features/tasks/components/task-row'
import { cn } from '@/lib/cn'
import { TASKS, type Frame } from '../keyboard'
import DayHead from './day-head'

const DAYS = [
  { date: 16, name: 'Wednesday', sub: 'Today' },
  { date: 17, name: 'Thursday', sub: 'Tomorrow' },
  { date: 18, name: 'Friday', sub: '18 Dec' },
]
/** px, and the same numbers as the classes below: the tasks lie over the days and are placed by sums. */
const TOP = 78
const ROW = 42
const GAP = 12

const Tick = ({ done }: { done?: boolean }) => (
  <span
    className={cn(
      'grid size-6 shrink-0 place-items-center border-2 transition-[border-radius,background-color,border-color] duration-200',
      done ? 'rounded-[12px] border-primary bg-primary text-on-primary' : 'rounded-[8px] border-current/50',
    )}
  >
    {done && <Check className="size-4 animate-pop" />}
  </span>
)

const Details = () => (
  <div className="absolute inset-x-3 top-3 z-20 animate-rise rounded-[24px] bg-bg p-5 shadow-[0_24px_50px_-16px_rgb(28_27_24/0.45)] outline-1 outline-outline-faint sm:right-3 sm:left-auto sm:w-90">
    <p className="font-display text-[22px] leading-tight font-extrabold">{TASKS.c}</p>
    <p className="mt-1 text-[14px] text-text-muted">Two nights. It gets cold after dark.</p>
    <ul className="mt-3 grid gap-2 text-[15px] font-medium">
      <li className="flex items-center gap-2.5">
        <Tick done /> Charger
      </li>
      <li className="flex items-center gap-2.5">
        <Tick /> Warm jacket
      </li>
    </ul>
    <p className="mt-3.5 flex flex-wrap gap-2 text-[13px] font-bold">
      <span className="flex items-center gap-1.5 rounded-full bg-secondary-container px-3 py-1.5 text-on-secondary-container">
        <Bell className="size-4" /> 7pm
      </span>
      <span className="flex items-center gap-1.5 rounded-full bg-tertiary-container px-3 py-1.5 text-on-tertiary-container">
        <Link2 className="size-4" /> Train tickets
      </span>
    </p>
  </div>
)

const Command = () => (
  <div className="absolute inset-x-3 top-3 z-20 mx-auto max-w-115 animate-rise rounded-[24px] bg-bg p-2.5 shadow-[0_24px_50px_-16px_rgb(28_27_24/0.45)] outline-1 outline-outline-faint">
    <p className="flex items-center gap-3 px-3 py-2.5 text-[17px] font-semibold">
      <Search className="size-5 text-text-muted" />
      pack
    </p>
    <p className="rounded-[16px] bg-primary-container px-4 py-3 text-[15px] font-bold text-on-primary-container">{TASKS.c}</p>
    <p className="px-4 pt-3 pb-2 text-[15px] font-medium text-text-muted">Pack the camera, in Trips</p>
  </div>
)

/** The planner as it answers each key. */
const KeyboardBoard = ({ frame, columns }: { frame: Frame; columns: 2 | 3 }) => (
  <div className="relative text-text">
    <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {DAYS.slice(0, columns).map((day, i) => (
        <div key={day.date} className={cn('h-54 rounded-column px-1.5 pt-4 sm:px-2.5', i === 0 ? 'on-today bg-bg' : 'bg-bg')}>
          <DayHead {...day} today={i === 0} />
        </div>
      ))}
    </div>
    {frame.days.slice(0, columns).flatMap((ids, day) =>
      ids.map((id, row) => {
        const colour = frame.colour?.[id]
        const done = frame.done?.includes(id)
        return (
          <div
            key={id}
            className="absolute top-0 left-0 px-1.5 transition-transform duration-350 ease-emphasized sm:px-2.5"
            style={{
              width: `calc((100% - ${(columns - 1) * GAP}px) / ${columns})`,
              transform: `translate(calc(${day} * (100% + ${GAP}px)), ${TOP + row * ROW}px)`,
              zIndex: frame.on === id ? 1 : 0,
            }}
          >
            <div
              className={cn(
                'flex h-10 items-center gap-2 rounded-row px-2 text-[13px] font-medium whitespace-nowrap transition-[background-color,box-shadow] duration-150 sm:gap-2.75 sm:text-[15px]',
                colour && HIGHLIGHT_CLASS[colour],
                frame.on === id && 'shadow-[inset_0_0_0_2.5px_var(--primary)]',
              )}
            >
              <Tick done={done} />
              <span className={cn('truncate transition-colors', done && 'text-text-muted line-through')}>{TASKS[id]}</span>
            </div>
          </div>
        )
      }),
    )}
    {frame.over === 'details' && <Details />}
    {frame.over === 'command' && <Command />}
  </div>
)

export default KeyboardBoard
