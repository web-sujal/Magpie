import { splitLinks, suggestLabel } from './links'
import { LIMITS } from './types'

/** What another app hands over. Apps fill these in as they like: most put the link in `text`. */
export type Shared = { title: string; text: string; url: string }
export type SharedTask = { text: string; notes: string; url: string | null }

const line = (text: string) => text.replace(/\s+/g, ' ').trim()

/**
 * Something shared as a task: a name, its link, and the rest as notes. Nothing
 * in it is read as a date or a repeat, since these are someone else's words.
 */
export const readShared = ({ title, text, url }: Shared): SharedTask | null => {
  const parts = splitLinks(text)
  const inText = parts.find((p) => p.kind === 'link')
  const link = splitLinks(url).find((p) => p.kind === 'link') ?? inText
  const body = parts
    .filter((p) => p !== inText || p.href !== link?.href)
    .map((p) => p.text)
    .join('')
    .trim()
  const name = line(title) || line(body.split('\n')[0]) || (link ? suggestLabel(link.href) : '')
  if (!name) return null
  const short = name.slice(0, LIMITS.taskText)
  return { text: short, notes: line(body) === short ? '' : body.slice(0, LIMITS.notes), url: link?.href ?? null }
}

/** Reads what the service worker put after the # in the address. Null when it is something else. */
export const sharedFromHash = (hash: string): SharedTask | null => {
  const raw = new URLSearchParams(hash.slice(1)).get('shared')
  if (!raw) return null
  try {
    const data = JSON.parse(raw) as Record<string, unknown> | null
    const field = (name: string) => (typeof data?.[name] === 'string' ? (data[name] as string) : '')
    return readShared({ title: field('title'), text: field('text'), url: field('url') })
  } catch {
    return null
  }
}
