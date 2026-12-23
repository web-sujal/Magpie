import { describe, expect, it } from 'vitest'
import { appLink, safeUrl, splitLinks } from './links'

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

describe('links that have an Android app', () => {
  it('open in the app, with the site to fall back on', () => {
    expect(appLink('https://youtu.be/GSwL3Lgw6zI?si=a')).toBe(
      'intent://youtu.be/GSwL3Lgw6zI?si=a#Intent;scheme=https;package=com.google.android.youtube;S.browser_fallback_url=https%3A%2F%2Fyoutu.be%2FGSwL3Lgw6zI%3Fsi%3Da;end',
    )
    expect(appLink('https://m.youtube.com/watch?v=a')).toContain('package=com.google.android.youtube;')
  })

  it('leave every other site alone', () => {
    expect(appLink('https://daily.dev/posts/a')).toBeNull()
    expect(appLink('https://notyoutube.com/a')).toBeNull()
  })
})
