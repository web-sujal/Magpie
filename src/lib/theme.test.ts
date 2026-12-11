import { beforeEach, describe, expect, it } from 'vitest'
import { applyTheme, THEME_KEY, themeScript } from './theme'

describe('theme', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-theme')
  })

  it('remembers a picked theme and the head script restores it before paint', () => {
    applyTheme('dark')
    document.documentElement.removeAttribute('data-theme') // a fresh page load
    new Function(themeScript)()
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('"system" forgets the choice so the OS setting wins again', () => {
    applyTheme('light')
    applyTheme('system')
    expect(localStorage.getItem(THEME_KEY)).toBeNull()
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false)
  })

  it('ignores junk in storage', () => {
    localStorage.setItem(THEME_KEY, 'neon')
    new Function(themeScript)()
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false)
  })
})
