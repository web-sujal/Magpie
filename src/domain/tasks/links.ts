import { LIMITS } from './types'

/** Only http and https ever become links. `javascript:`, `data:` and friends are refused. */
export const safeUrl = (raw: string): string | null => {
  const text = raw.trim()
  if (!text || text.length > LIMITS.url) return null
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : /^www\./i.test(text) ? `https://${text}` : null
  if (!withScheme) return null
  try {
    const url = new URL(withScheme)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (!url.hostname.includes('.') && url.hostname !== 'localhost') return null
    return url.href
  } catch {
    return null
  }
}

const URL_IN_TEXT = /\b(?:https?:\/\/|www\.)[^\s<>"']+/gi
const TRAILING_PUNCTUATION = /[.,;:!?)\]}]+$/

export type TextPart = { kind: 'text'; text: string } | { kind: 'link'; text: string; href: string }

/** Split task text into plain parts and safe links, for display. */
export const splitLinks = (text: string): TextPart[] => {
  const parts: TextPart[] = []
  let last = 0
  for (const match of text.matchAll(URL_IN_TEXT)) {
    const raw = match[0].replace(TRAILING_PUNCTUATION, '')
    const href = safeUrl(raw)
    if (!href) continue
    const start = match.index!
    if (start > last) parts.push({ kind: 'text', text: text.slice(last, start) })
    parts.push({ kind: 'link', text: raw, href })
    last = start + raw.length
  }
  if (last < text.length) parts.push({ kind: 'text', text: text.slice(last) })
  return parts
}

/** A short label for a pasted link: the site name without "www.". */
export const suggestLabel = (href: string) => {
  try {
    return new URL(href).hostname.replace(/^www\./, '')
  } catch {
    return href
  }
}
