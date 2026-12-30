import { describe, expect, it } from 'vitest'
import { splitLines, tidyText } from './lines'

const texts = (input: string) => splitLines(input).map((l) => l.text)

describe('splitLines', () => {
  it('makes one line per task and leaves out empty ones and rules', () => {
    expect(texts('Milk\n\n  Eggs\n---\nBread\n')).toEqual(['Milk', 'Eggs', 'Bread'])
  })

  it('drops the markers of a pasted list, and nothing else', () => {
    expect(texts('- Milk\n• Eggs\n1. Bread\n2) Jam\n- [x] Tea\n[ ] Rice')).toEqual(['Milk', 'Eggs', 'Bread', 'Jam', 'Tea', 'Rice'])
    expect(texts('10 push ups\n# Errands\n-5 degrees\n3.5 km run')).toEqual(['10 push ups', '# Errands', '-5 degrees', '3.5 km run'])
  })

  it('knows where each line begins', () => {
    const input = '- Milk\n\n- Eggs'
    for (const { text, start } of splitLines(input)) expect(input.slice(start, start + text.length)).toBe(text)
  })
})

it('tidyText keeps line breaks and tidies the rest', () => {
  expect(tidyText('  Pack   bags \n\n  passport\r\n')).toBe('Pack bags\npassport')
})
