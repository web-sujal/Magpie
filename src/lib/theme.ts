export type Theme = 'light' | 'dark' | 'system'

/** The `--bg` of each theme and the `--dim` around a single day (tokens.css), for what the browser draws around the page. */
export const BACKGROUND = { light: '#fbf8f3', dark: '#141311', dimmed: '#cdaea2' } as const

export const THEME_KEY = 'magpie:theme'

/** Runs in <head> before the first paint, so a saved theme never flashes. */
export const themeScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`

/** Android's status bar and the installed app's title bar take the colour of the page, not the system's theme. */
export const paintStatusBar = (theme: Theme, dimmed = false) =>
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    const dark = theme === 'system' ? meta.media.includes('dark') : theme === 'dark'
    meta.content = dark ? BACKGROUND.dark : dimmed ? BACKGROUND.dimmed : BACKGROUND.light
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
