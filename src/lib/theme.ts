export type Theme = 'light' | 'dark' | 'system'

export const THEME_KEY = 'magpie:theme'

/** Runs in <head> before the first paint, so a saved theme never flashes. */
export const themeScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`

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
