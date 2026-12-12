'use client'

import { Link2, MoreVertical, X } from '@/components/icons'
import { useState } from 'react'
import { safeUrl, splitLinks } from '@/domain/tasks/links'
import type { Link } from '@/domain/tasks/types'
import { LIMITS } from '@/domain/tasks/types'

/** No request is made to the site or an icon service: a coloured first letter, in the site's colour when known. */
const SITE_COLOURS: Record<string, string> = {
  'github.com': '#24292f',
  'youtube.com': '#ff0033',
  'docs.google.com': '#1a73e8',
  'drive.google.com': '#1a73e8',
  'google.com': '#4285f4',
  'notion.so': '#191919',
  'figma.com': '#a259ff',
  'wikipedia.org': '#636466',
  'amazon.in': '#ff9900',
  'amazon.com': '#ff9900',
  'reddit.com': '#ff4500',
  'linkedin.com': '#0a66c2',
  'x.com': '#000000',
  'twitter.com': '#1d9bf0',
  'medium.com': '#000000',
  'stackoverflow.com': '#f48024',
  'spotify.com': '#1db954',
  'netflix.com': '#e50914',
  'maps.google.com': '#34a853',
}

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

const SiteIcon = ({ url }: { url: string }) => {
  const h = host(url)
  const colour = SITE_COLOURS[h] ?? Object.entries(SITE_COLOURS).find(([d]) => h.endsWith(`.${d}`))?.[1]
  return (
    <span
      className="grid size-7 shrink-0 place-items-center rounded-lg text-[13px] font-extrabold text-white"
      style={{ background: colour ?? 'var(--secondary)' }}
    >
      {h[0]?.toUpperCase() ?? '?'}
    </span>
  )
}

type Props = {
  links: Link[]
  taskText: string
  onAdd: (url: string) => Promise<string | null>
  onRename: (id: string, label: string) => void
  onRemove: (id: string) => void
}

/** One link per row: site icon, label, quiet domain. Pasting adds the link and selects a suggested label. */
const Resources = ({ links, taskText, onAdd, onRename, onRemove }: Props) => {
  const [draft, setDraft] = useState('')
  const [refused, setRefused] = useState(false)
  const [renaming, setRenaming] = useState<string | null>(null)
  const inText = splitLinks(taskText)
    .flatMap((p) => (p.kind === 'link' ? [p.href] : []))
    .filter((href) => !links.some((l) => l.url === href))

  const submit = async (value: string) => {
    if (!safeUrl(value)) {
      setRefused(true)
      return
    }
    setRefused(false)
    setDraft('')
    const id = await onAdd(value)
    if (id) setRenaming(id)
  }

  return (
    <div className="flex flex-col gap-0.5">
      {links.map((link) => (
        <div key={link.id} className="group flex items-center gap-3 rounded-xl py-1.5 pr-1">
          <SiteIcon url={link.url} />
          {renaming === link.id ? (
            <input
              autoFocus
              aria-label="Link label"
              defaultValue={link.label}
              maxLength={LIMITS.listName}
              onFocus={(e) => e.target.select()}
              onBlur={(e) => {
                setRenaming(null)
                if (e.target.value.trim() && e.target.value !== link.label) onRename(link.id, e.target.value)
              }}
              onKeyDown={(e) => {
                e.stopPropagation()
                if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur()
              }}
              className="min-w-0 flex-1 rounded-md bg-surface-high px-1 text-[14.5px] font-semibold outline-none"
            />
          ) : (
            <a href={link.url} target="_blank" rel="noopener noreferrer" className="flex min-w-0 flex-1 items-baseline gap-2">
              <span className="truncate text-[14.5px] font-semibold">{link.label}</span>
              <span className="shrink-0 text-[12px] text-text-muted">{host(link.url)}</span>
            </a>
          )}
          <span className="flex opacity-0 group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100">
            <button
              type="button"
              aria-label="Rename link"
              onClick={() => setRenaming(link.id)}
              className="grid size-7 place-items-center rounded-full hover:bg-surface-high"
            >
              <MoreVertical className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Remove link"
              onClick={() => onRemove(link.id)}
              className="grid size-7 place-items-center rounded-full hover:bg-surface-high"
            >
              <X className="size-4" />
            </button>
          </span>
        </div>
      ))}
      {inText.map((href) => (
        <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl py-1.5">
          <SiteIcon url={href} />
          <span className="truncate text-[14.5px] font-semibold">{host(href)}</span>
          <span className="text-[12px] text-text-muted">in the task name</span>
        </a>
      ))}
      <label className="flex items-center gap-3 rounded-xl py-1.5 text-text-muted">
        <Link2 className="size-5" />
        <input
          value={draft}
          placeholder="Paste a link"
          aria-label="Paste a link"
          onChange={(e) => {
            setDraft(e.target.value)
            setRefused(false)
          }}
          onPaste={(e) => {
            const text = e.clipboardData.getData('text')
            if (safeUrl(text)) {
              e.preventDefault()
              void submit(text)
            }
          }}
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Enter' && draft.trim()) void submit(draft)
            if (e.key === 'Escape') e.currentTarget.blur()
          }}
          className="min-w-0 flex-1 bg-transparent text-[14.5px] font-medium text-text outline-none placeholder:text-text-muted"
        />
      </label>
      {refused && <p className="pl-8 text-[12.5px] font-semibold text-primary">Only http and https links work here.</p>}
    </div>
  )
}

export default Resources
