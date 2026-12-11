import { describe, expect, it } from 'vitest'
import { safeUrl, splitLinks } from './links'
import { parseQuickAdd } from './quick-add'

describe('quick add', () => {
  it('"# " makes a heading', () => {
    expect(parseQuickAdd('#  Errands ')).toEqual({ kind: 'heading', text: 'Errands' })
  })

  it('a trailing "every …" makes a repeating task', () => {
    expect(parseQuickAdd('Water plants every weekend')).toEqual({
      kind: 'task',
      text: 'Water plants',
      repeat: { freq: 'week', interval: 1, weekdays: ['sat', 'sun'] },
    })
  })

  it('Someday tasks cannot repeat, so the phrase stays text there', () => {
    expect(parseQuickAdd('Water plants every weekend', { allowRepeat: false })).toEqual({
      kind: 'task',
      text: 'Water plants every weekend',
      repeat: null,
    })
  })

  it('blank input creates nothing', () => {
    expect(parseQuickAdd('   ')).toBeNull()
  })
})

describe('links', () => {
  it('only http and https become links', () => {
    expect(safeUrl('https://example.com/a')).toBe('https://example.com/a')
    expect(safeUrl('www.example.com')).toBe('https://www.example.com/')
    expect(safeUrl('javascript:alert(1)')).toBeNull()
    expect(safeUrl('JaVaScRiPt:alert(1)')).toBeNull()
    expect(safeUrl('data:text/html,<b>x</b>')).toBeNull()
    expect(safeUrl('file:///etc/passwd')).toBeNull()
  })

  it('finds links in task text and leaves trailing punctuation out', () => {
    expect(splitLinks('Read https://example.com/post, then reply')).toEqual([
      { kind: 'text', text: 'Read ' },
      { kind: 'link', text: 'https://example.com/post', href: 'https://example.com/post' },
      { kind: 'text', text: ', then reply' },
    ])
  })
})
