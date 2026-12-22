import { describe, expect, it } from 'vitest'
import { safeUrl, splitLinks } from './links'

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
