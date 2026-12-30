import type { SVGProps } from 'react'
import { cn } from '@/lib/cn'
import { PATHS } from './paths'

type Props = Omit<SVGProps<SVGSVGElement>, 'fill'> & {
  /** Filled when selected or active, outlined at rest (DESIGN.md). */
  fill?: boolean
  /** Accepted so call sites written for line icons keep working; ignored. */
  strokeWidth?: number
}

export type IconComponent = (props: Props) => React.ReactElement

const make = (name: keyof typeof PATHS): IconComponent => {
  const Icon = ({ fill, strokeWidth: _, className, ...rest }: Props) => (
    <svg
      viewBox="0 -960 960 960"
      width={24}
      height={24}
      fill="currentColor"
      aria-hidden
      focusable={false}
      className={cn('shrink-0', className)}
      {...rest}
    >
      {/* Icons that can be filled pop when they switch (globals.css .icon-swap). */}
      <path key={fill ? 'f' : 'o'} d={PATHS[name][fill ? 1 : 0]} className={fill === undefined ? undefined : 'icon-swap'} />
    </svg>
  )
  Icon.displayName = name
  return Icon
}

export const AddBelow = make('AddBelow')
export const Archive = make('Archive')
export const ArrowRight = make('ArrowRight')
export const ArrowUp = make('ArrowUp')
export const Bell = make('Bell')
export const Clock = make('Clock')
export const CalendarDays = make('CalendarDays')
export const CalendarToday = make('CalendarToday')
export const Chat = make('Chat')
export const Check = make('Check')
export const CheckCircle = make('CheckCircle')
export const ChevronDown = make('ChevronDown')
export const ChevronFirst = make('ChevronFirst')
export const ChevronLast = make('ChevronLast')
export const ChevronLeft = make('ChevronLeft')
export const ChevronRight = make('ChevronRight')
export const ChevronUp = make('ChevronUp')
export const CircleHelp = make('CircleHelp')
export const CornerDownLeft = make('CornerDownLeft')
export const EditNote = make('EditNote')
export const Heading = make('Heading')
export const Highlighter = make('Highlighter')
export const Link2 = make('Link2')
export const ListChecks = make('ListChecks')
export const Keyboard = make('Keyboard')
export const ListTodo = make('ListTodo')
export const Maximize2 = make('Maximize2')
export const Minus = make('Minus')
export const Moon = make('Moon')
export const MoreVertical = make('MoreVertical')
export const NotebookText = make('NotebookText')
export const Palette = make('Palette')
export const PanelBottom = make('PanelBottom')
export const PanelBottomOpen = make('PanelBottomOpen')
export const Pencil = make('Pencil')
export const Person = make('Person')
export const Plus = make('Plus')
export const Repeat2 = make('Repeat2')
export const Search = make('Search')
export const Settings = make('Settings')
export const Star = make('Star')
export const Sun = make('Sun')
export const Tomorrow = make('Tomorrow')
export const Trash2 = make('Trash2')
export const Undo = make('Undo')
export const X = make('X')
