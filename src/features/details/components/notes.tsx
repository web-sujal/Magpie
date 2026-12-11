'use client'

import { useEffect, useRef, useState } from 'react'
import Markdown from 'react-markdown'
import { safeUrl } from '@/domain/tasks/links'
import { LIMITS } from '@/domain/tasks/types'
import { cn } from '@/lib/cn'

type Props = { value: string; onChange: (value: string) => void }

/**
 * Markdown notes, shown formatted until clicked. Raw HTML is never rendered and
 * only http(s) links survive. Long notes show about four lines; the first click
 * shows all, the next one edits. Saved while typing.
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
        className="w-full resize-none rounded-xl bg-surface-high/60 px-3 py-2 text-[15px] leading-6 outline-none"
      />
    )
  }

  if (!value.trim()) {
    return (
      <button type="button" onClick={startEditing} className="text-left text-[15px] font-medium text-text-muted hover:text-text">
        Add notes
      </button>
    )
  }

  return (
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
      className={cn('markdown cursor-text text-[15px] leading-6', long && !expanded && 'line-clamp-4')}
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
  )
}

export default Notes
