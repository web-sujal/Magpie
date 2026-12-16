'use client'

import { useEffect, useRef, useState } from 'react'
import Markdown from 'react-markdown'
import { safeUrl } from '@/domain/tasks/links'
import { LIMITS } from '@/domain/tasks/types'
import { cn } from '@/lib/cn'

// One box for reading and editing, so the text never jumps; editing only deepens the background.
const BOX = '-ml-2.5 block w-[calc(100%+10px)] rounded-[12px] px-2.5 py-1.5 text-[15px] leading-6'

type Props = { value: string; onChange: (value: string) => void }

/**
 * Markdown notes, shown formatted until clicked. Raw HTML is never rendered and
 * only http(s) links survive. Long notes show about four lines fading out, with
 * "Show all" and "Show less" to switch; a click on shown notes edits. Saved while typing.
 */
const Notes = ({ value, onChange }: Props) => {
  const [editing, setEditing] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [draft, setDraft] = useState(value)
  const box = useRef<HTMLTextAreaElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const long = value.split('\n').length > 4 || value.length > 280

  useEffect(() => {
    const el = box.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${Math.max(el.scrollHeight, 96)}px`
  }, [draft, editing])

  const startEditing = () => {
    setDraft(value)
    setEditing(true)
  }

  const change = (next: string) => {
    setDraft(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => onChange(next), 400)
  }

  const flush = () => {
    clearTimeout(timer.current)
    if (draft !== value) onChange(draft)
    setEditing(false)
  }

  if (editing) {
    return (
      <textarea
        ref={box}
        autoFocus
        aria-label="Notes"
        value={draft}
        maxLength={LIMITS.notes}
        placeholder="Add notes"
        onChange={(e) => change(e.target.value)}
        onBlur={flush}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            e.currentTarget.blur()
          }
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
            e.preventDefault()
            const el = e.currentTarget
            const { selectionStart: a, selectionEnd: b } = el
            const next = `${draft.slice(0, a)}**${draft.slice(a, b)}**${draft.slice(b)}`
            change(next)
            requestAnimationFrame(() => el.setSelectionRange(a + 2, b + 2))
          }
        }}
        className={cn(BOX, 'resize-none bg-surface outline-none')}
      />
    )
  }

  if (!value.trim()) {
    return (
      <button
        type="button"
        onClick={startEditing}
        className={cn(BOX, 'text-left font-medium text-text-muted transition-colors duration-150 hover:bg-surface-low hover:text-text')}
      >
        Add notes
      </button>
    )
  }

  const cut = long && !expanded
  return (
    <>
      <div
        role="button"
        tabIndex={0}
        aria-label="Edit notes"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('a')) return
          if (long && !expanded) setExpanded(true)
          else startEditing()
        }}
        onKeyDown={(e) => e.key === 'Enter' && startEditing()}
        className={cn(
          BOX,
          'markdown cursor-text transition-colors duration-150 hover:bg-surface-low',
          cut && 'max-h-[calc(1.5rem*4+10px)] cursor-pointer overflow-hidden mask-[linear-gradient(#000_55%,transparent)]',
        )}
      >
        <Markdown
          skipHtml
          urlTransform={(url) => safeUrl(url) ?? ''}
          components={{
            a: ({ href, children }) =>
              href ? (
                <a href={href} target="_blank" rel="noopener noreferrer">
                  {children}
                </a>
              ) : (
                <span>{children}</span>
              ),
          }}
        >
          {value}
        </Markdown>
      </div>
      {long && (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="-ml-2.5 rounded-[10px] px-2.5 py-2 text-[13px] font-bold text-primary transition-colors hover:bg-current/[0.05]"
        >
          {expanded ? 'Show less' : 'Show all'}
        </button>
      )}
    </>
  )
}

export default Notes
