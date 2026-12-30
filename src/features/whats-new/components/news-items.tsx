import type { ReactNode } from 'react'
import { ArrowRight, CornerDownLeft, Plus } from '@/components/icons'
import { cn } from '@/lib/cn'

type Item = {
  id: string
  title: string
  /** How to do it, with a keyboard and on the phone. Each device shows its own. */
  laptop: ReactNode
  phone: ReactNode
  /** The colour behind the picture. */
  tone: string
  picture: (phone: boolean) => ReactNode
}

const Key = ({ children }: { children: ReactNode }) => (
  <kbd className="mx-0.5 inline-flex h-6 items-center gap-1 rounded-lg bg-surface-highest px-2 align-middle font-sans text-[12.5px] font-bold whitespace-nowrap text-text">
    {children}
  </kbd>
)

const Paper = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn('rounded-[18px] bg-bg px-4 py-3 text-[15px] leading-6 font-semibold text-text', className)}>{children}</div>
)

const Row = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn('relative flex items-center gap-2.5 rounded-[14px] py-1', className)}>
    <span className="size-4 shrink-0 rounded-[6px] border-2 border-outline" />
    {children}
  </div>
)

const LIST = ['Milk', 'Eggs', 'Bread']

/** Newest first. Only what needs explaining, in a sentence or two; the rest is in the releases on GitHub. See `news.ts`. */
export const NEWS: Item[] = [
  {
    id: 'add-below',
    title: 'Add it right where it belongs',
    laptop: (
      <>
        Click a task and press <Key>N</Key>. What you type goes right below it, and so does the next one. <Key>Esc</Key> when you’re done.
      </>
    ),
    phone: <>Tap a task, then the + on its edge. What you type goes right below it, and so does the next one.</>,
    tone: 'bg-secondary-container',
    picture: (phone) => (
      <Paper className="w-56 px-2.5">
        <Row className="px-2.5 shadow-[0_0_0_2.5px_var(--primary)]">
          Laptop
          {phone && (
            <span className="absolute right-4 -bottom-3 z-10 grid size-6 place-items-center rounded-full bg-primary text-on-primary">
              <Plus className="size-4" />
            </span>
          )}
        </Row>
        <Row className="mt-1.5 bg-tertiary-container px-2.5 text-on-tertiary-container">Charger</Row>
        <Row className="px-2.5">Gloves</Row>
      </Paper>
    ),
  },
  {
    id: 'lines',
    title: 'Paste a whole list',
    laptop: (
      <>
        Paste a few lines, or start a new one with <Key>Shift Enter</Key>. Then <Key>Enter</Key> makes each line a task, and{' '}
        <Key>Ctrl Enter</Key> keeps them together as one.
      </>
    ),
    phone: <>Paste or type a few lines, and pick “3 tasks” or “One task”. The red button adds them.</>,
    tone: 'bg-tertiary-container text-on-tertiary-container',
    picture: (phone) => (
      <>
        <Paper>
          {LIST.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </Paper>
        {phone ? <ArrowRight className="size-6" /> : <CornerDownLeft className="size-6" />}
        <Paper className="py-2">
          {LIST.map((line) => (
            <Row key={line}>{line}</Row>
          ))}
        </Paper>
      </>
    ),
  },
  {
    id: 'weekly',
    title: 'Goals for the week, not a day',
    laptop: <>Type “twice a week” after a task. It waits on today until you’ve done it twice, then it’s back on Monday.</>,
    phone: <>Type “twice a week” after a task. It waits on today until you’ve done it twice, then it’s back on Monday.</>,
    tone: 'bg-primary-container',
    picture: () => (
      <Paper>
        Go for a run <span className="rounded-md bg-tertiary-container px-1 text-on-tertiary-container">twice a week</span>
      </Paper>
    ),
  },
]
