'use client'

import { useState } from 'react'
import type { Day } from '@/domain/dates/dates'
import { timeOf } from '@/domain/dates/time'
import { splitLines } from '@/domain/tasks/lines'
import { allPhrases, describeQuickAdd, parseQuickAdd, phrasesOf, unclearTime } from '@/domain/tasks/quick-add'
import { LIMITS } from '@/domain/tasks/types'
import { useToday } from '@/features/shell/hooks/useToday'

type Field = HTMLInputElement | HTMLTextAreaElement

/**
 * Text being typed, with the dates and repeats understood in it. Backspace right
 * after a highlighted phrase turns it back into plain text instead of deleting.
 * `day` is where it is typed (null in a Someday list). Phrases already in
 * `initial` stay plain: they were saved as text before. `stays`: the task being
 * edited is on a day, so a time typed alone does not move it.
 * Several lines are a task each, unless they are asked to stay one.
 */
export const useTyped = (day: Day | null, initial = '', stays = false) => {
  const today = useToday()
  const editing = initial !== ''
  const [value, setValue] = useState(initial)
  const [dismissed, setDismissed] = useState<string[]>(() => (editing ? allPhrases(initial, { today, day, stays, editing }) : []))
  const [together, setTogether] = useState(false)
  const parse = (text: string) => parseQuickAdd(text, { today, day, stays, editing, now: timeOf(new Date()), dismissed })

  const found = editing || !value.includes('\n') ? [] : splitLines(value)
  /** Too much for one name can only be split. */
  const lines = found.length > 1 ? { count: found.length, canJoin: value.trim().length <= LIMITS.taskText } : null
  const split = lines !== null && !(together && lines.canJoin)
  const parsed = split ? null : parse(value)
  const marks = split
    ? found.flatMap(({ text, start }) => (parse(text)?.marks ?? []).map((m) => ({ start: m.start + start, end: m.end + start })))
    : (parsed?.marks ?? [])

  const set = (next: string) => {
    setValue(next)
    if (!next.includes('\n')) setTogether(false)
    // A phrase that is no longer there counts again when it is typed again.
    setDismissed((now) => now.filter((p) => next.toLowerCase().includes(p)))
  }

  /**
   * Compares texts instead of listening for the key: phone keyboards do not
   * report Backspace as a key press.
   */
  const onChange = (el: Field, native?: Event) => {
    const next = el.value
    const caret = el.selectionStart
    const mark = marks.find((m) => m.end - 1 === caret && next === value.slice(0, m.end - 1) + value.slice(m.end))
    if (!mark || (native as InputEvent | undefined)?.inputType === 'deleteContentForward') return set(next)
    setDismissed((now) => [...now, ...phrasesOf(value, [mark])])
    requestAnimationFrame(() => el.setSelectionRange(mark.end, mark.end))
  }

  return {
    value,
    /** What to add: the text, or each of its lines. */
    toAdd: split ? found.map((l) => l.text) : value,
    /** Set when there is more than one line, so there is something to ask. */
    lines: lines && { ...lines, split, setSplit: (on: boolean) => setTogether(!on) },
    set,
    onChange,
    marks,
    dismissed,
    parsed,
    unclear: unclearTime(value, parsed),
    hint: describeQuickAdd(parsed, today, day),
  }
}

export type Typed = ReturnType<typeof useTyped>
