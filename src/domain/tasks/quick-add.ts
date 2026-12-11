import { parseRepeat } from '../repeat/parse'
import type { RepeatRule } from '../repeat/rule'
import { LIMITS } from './types'

export type QuickAdd =
  | { kind: 'heading'; text: string }
  | { kind: 'task'; text: string; repeat: RepeatRule | null }

/**
 * What the composer will create from typed text, or null for nothing.
 * "# Errands" → heading. "Water plants every weekend" → a repeating task.
 */
export const parseQuickAdd = (input: string, { allowRepeat = true } = {}): QuickAdd | null => {
  const text = input.replace(/\s+/g, ' ').trim().slice(0, LIMITS.taskText)
  if (!text) return null

  const heading = /^#\s+(.+)$/.exec(text)
  if (heading) return { kind: 'heading', text: heading[1].trim() }

  const repeat = allowRepeat ? parseRepeat(text) : null
  if (repeat) return { kind: 'task', text: repeat.text, repeat: repeat.rule }

  return { kind: 'task', text, repeat: null }
}
