/** The parts of the Navigation API used here; not every browser has it. */
type Entry = { key: string; url: string | null; index: number; sameDocument: boolean }
type Navigation = { currentEntry: Entry | null; entries: () => Entry[]; traverseTo: (key: string) => unknown }

/**
 * Days is the start of the app, so going to it goes back to it, as Android apps do: pressing back on Days then
 * leaves Magpie instead of walking through every page seen. False when there is no Days to go back to.
 */
export const goHome = () => {
  const nav = (window as { navigation?: Navigation }).navigation
  const at = nav?.currentEntry?.index ?? 0
  const home = nav
    ?.entries()
    .slice(0, at)
    .findLast((e) => e.sameDocument && e.url !== null && new URL(e.url).pathname === '/')
  if (!nav || !home) return false
  nav.traverseTo(home.key)
  return true
}
