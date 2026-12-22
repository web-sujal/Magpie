import { describe, expect, it } from 'vitest'
import { readShared, sharedFromHash } from './shared'

const read = (shared: Partial<Parameters<typeof readShared>[0]>) => readShared({ title: '', text: '', url: '', ...shared })

describe('shared from another app', () => {
  it.each([
    [
      'a page with its link in text',
      { title: 'How to make dosa', text: 'https://example.com/dosa' },
      'How to make dosa',
      '',
      'https://example.com/dosa',
    ],
    [
      'a page with its link in url',
      { title: 'How to make dosa', url: 'https://example.com/dosa' },
      'How to make dosa',
      '',
      'https://example.com/dosa',
    ],
    ['a sentence around a link', { text: 'Look at this https://example.com/a' }, 'Look at this', '', 'https://example.com/a'],
    ['only a link', { text: 'https://www.example.com/a' }, 'example.com', '', 'https://www.example.com/a'],
    ['a title said twice', { title: 'Dune', text: 'Dune\nhttps://example.com/dune' }, 'Dune', '', 'https://example.com/dune'],
    ['a date in someone else’s words', { text: 'Sale ends tomorrow at 5pm' }, 'Sale ends tomorrow at 5pm', '', null],
    ['several lines', { text: 'Rice\nLentils\nSalt' }, 'Rice', 'Rice\nLentils\nSalt', null],
    ['a title and a quote', { title: 'Dosa', text: 'Soak overnight.' }, 'Dosa', 'Soak overnight.', null],
  ])('%s', (_, shared, text, notes, url) => expect(read(shared)).toEqual({ text, notes, url }))

  it('keeps no unsafe link, and makes nothing out of nothing', () => {
    expect(read({ title: 'Hi', url: 'javascript:alert(1)' })).toMatchObject({ url: null })
    expect(read({ text: '  ' })).toBeNull()
  })

  it('reads the address, and ignores anything odd in it', () => {
    expect(sharedFromHash(`#shared=${encodeURIComponent(JSON.stringify({ title: 'A & B', text: '50% #off' }))}`)).toMatchObject({
      text: 'A & B',
      notes: '50% #off',
    })
    for (const hash of ['', '#reminders', '#shared=nope', '#shared=null', '#shared=%7B%22title%22%3A5%7D'])
      expect(sharedFromHash(hash)).toBeNull()
  })
})
