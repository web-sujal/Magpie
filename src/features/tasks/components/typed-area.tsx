'use client'

import { forwardRef, type TextareaHTMLAttributes } from 'react'
import { LIMITS } from '@/domain/tasks/types'
import { cn } from '@/lib/cn'
import type { Typed } from '../hooks/useTyped'
import { Marked } from './typed-input'

type Props = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'> & { typed: Typed }

/**
 * A field that grows with its lines and highlights dates and repeats as they are typed. The coloured copy under it
 * gives the height, so both always wrap and scroll as one. `className` must set the text style.
 */
const TypedArea = forwardRef<HTMLTextAreaElement, Props>(({ typed, className, ...rest }, ref) => (
  <span className="block max-h-40 min-w-0 flex-1 [scrollbar-width:thin] overflow-y-auto overscroll-contain">
    <span className="relative block">
      <span aria-hidden className={cn('block break-words whitespace-pre-wrap text-transparent', className)}>
        <Marked value={typed.value} marks={typed.marks} />
        {/* A last line that is still empty needs something in it to have a height. */}
        {'\u200b'}
      </span>
      <textarea
        ref={ref}
        rows={1}
        maxLength={LIMITS.notes}
        {...rest}
        value={typed.value}
        onChange={(e) => {
          // The limit is for each task, and each line can be one.
          const fits = e.target.value
            .split('\n')
            .map((line) => line.slice(0, LIMITS.taskText))
            .join('\n')
          if (fits === e.target.value) typed.onChange(e.target, e.nativeEvent)
          else typed.set(fits)
        }}
        className={cn(
          'absolute inset-0 block size-full resize-none overflow-hidden bg-transparent break-words outline-none placeholder:text-text-muted',
          className,
        )}
      />
    </span>
  </span>
))
TypedArea.displayName = 'TypedArea'

export default TypedArea
