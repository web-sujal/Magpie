import { expect, test } from 'vitest'
import { parseQuickAdd } from '@/domain/tasks/quick-add'
import { PHRASES } from './phrases'

const today = '2026-12-16'

test.each(PHRASES.flat())('Magpie really understands "%s"', (phrase) => {
  const parsed = parseQuickAdd(phrase, { today, day: today, now: '10:00' })
  expect(parsed?.marks.length).toBeGreaterThan(0)
  // All of the "when" is understood, so none of it stays behind in the name.
  expect(parsed?.text).not.toMatch(/\d|every|next|tonight|tomorrow|end of|\bin\b|\bon\b/)
})
