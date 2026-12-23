export type Theme = 'light' | 'dark' | 'system'

/** The `--bg` of each theme (tokens.css), for what the browser draws around the page. */
export const BACKGROUND = { light: '#fbf8f3', dark: '#141311' } as const

export const THEME_KEY = 'magpie:theme'

/** Runs in <head> before the first paint, so a saved theme never flashes. */
export const themeScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`

/** Android's status bar takes the picked theme's background, not the system's. */
export const paintStatusBar = (theme: Theme) =>
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    const dark = theme === 'system' ? meta.media.includes('dark') : theme === 'dark'
    meta.content = dark ? BACKGROUND.dark : BACKGROUND.light
  })

export const applyTheme = (theme: Theme) => {
  const root = document.documentElement
  if (theme === 'system') {
    root.removeAttribute('data-theme')
    localStorage.removeItem(THEME_KEY)
  } else {
    root.setAttribute('data-theme', theme)
    localStorage.setItem(THEME_KEY, theme)
  }
}
