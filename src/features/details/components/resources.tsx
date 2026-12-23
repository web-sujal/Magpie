'use client'

import { Link2, Pencil, X } from '@/components/icons'
import { useState } from 'react'
import {
  siDiscord,
  siGithub,
  siGitlab,
  siGoogle,
  siGoogledocs,
  siGoogledrive,
  siGooglemaps,
  siInstagram,
  siLinear,
  siMedium,
  siNetflix,
  siNotion,
  siReddit,
  siSpotify,
  siStackoverflow,
  siSupabase,
  siVercel,
  siWikipedia,
  siX,
  siYoutube,
  type SimpleIcon,
} from 'simple-icons'
import { safeUrl, splitLinks } from '@/domain/tasks/links'
import type { Link } from '@/domain/tasks/types'
import { LIMITS } from '@/domain/tasks/types'
import { cn } from '@/lib/cn'
import RowAction from './row-action'

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

const TILES = [
  'bg-red-container text-on-primary-container',
  'bg-amber-container text-on-amber-container',
  'bg-secondary-container text-on-secondary-container',
  'bg-tertiary-container text-on-tertiary-container',
]

// Well-known sites show their logo. Near-black logos take the text colour so they read in dark mode too.
const BRANDS: [string, SimpleIcon][] = [
  ['github.com', siGithub],
  ['gitlab.com', siGitlab],
  ['youtube.com', siYoutube],
  ['youtu.be', siYoutube],
  ['docs.google.com', siGoogledocs],
  ['drive.google.com', siGoogledrive],
  ['maps.google.com', siGooglemaps],
  ['google.com', siGoogle],
  ['notion.so', siNotion],
  ['x.com', siX],
  ['twitter.com', siX],
  ['reddit.com', siReddit],
  ['wikipedia.org', siWikipedia],
  ['spotify.com', siSpotify],
  ['netflix.com', siNetflix],
  ['medium.com', siMedium],
  ['stackoverflow.com', siStackoverflow],
  ['instagram.com', siInstagram],
  ['discord.com', siDiscord],
  ['linear.app', siLinear],
  ['vercel.com', siVercel],
  ['supabase.com', siSupabase],
]
const DARK = new Set(['000000', '181717'])

// Figma's mark is five colours; the one-colour version reads as a different logo.
const FigmaLogo = () => (
  <svg viewBox="0 0 38 57" aria-hidden className="h-4.25">
    <path fill="#1abcfe" d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0z" />
    <path fill="#0acf83" d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0z" />
    <path fill="#ff7262" d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19z" />
    <path fill="#f24e1e" d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5z" />
    <path fill="#a259ff" d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5z" />
  </svg>
)

/** No request is made to the site or an icon service: a bundled logo for well-known sites, else the first letter on a tile coloured by the name. */
const SiteIcon = ({ url }: { url: string }) => {
  const h = host(url)
  const brand = BRANDS.find(([d]) => h === d || h.endsWith(`.${d}`))?.[1]
  if (h === 'figma.com' || h.endsWith('.figma.com'))
    return (
      <span className="grid size-7.5 shrink-0 place-items-center rounded-[10px] bg-surface-high">
        <FigmaLogo />
      </span>
    )
  if (brand)
    return (
      <span className="grid size-7.5 shrink-0 place-items-center rounded-[10px] bg-surface-high">
        <svg viewBox="0 0 24 24" aria-hidden className="size-4.25" fill={DARK.has(brand.hex) ? 'currentColor' : `#${brand.hex}`}>
          <path d={brand.path} />
        </svg>
      </span>
    )
  const name = h.split('.').slice(-2)[0] ?? h
  const tile = TILES[[...h].reduce((sum, c) => sum + c.charCodeAt(0), 0) % TILES.length]
  return (
    <span className={cn('grid size-7.5 shrink-0 place-items-center rounded-[10px] font-display text-[15px] font-extrabold', tile)}>
      {name[0]?.toUpperCase() ?? '?'}
    </span>
  )
}

const ROW =
  'group relative -mx-2.5 flex min-h-11.5 phone:min-h-12 items-center gap-3 rounded-[14px] pr-1 pl-2 transition-colors duration-150 hover:bg-current/[0.05] focus-within:bg-current/[0.05]'
type Props = {
  links: Link[]
  taskText: string
  onAdd: (url: string) => Promise<string | null>
  onEdit: (id: string, patch: { label: string; url: string }) => void
  onRemove: (id: string) => void
}

/** Edit a link's label and address together; Enter or leaving both saves, Escape cancels. */
const LinkEditor = ({
  link,
  onSave,
  onDone,
}: {
  link: Link
  onSave: (patch: { label: string; url: string }) => void
  onDone: () => void
}) => {
  const [label, setLabel] = useState(link.label)
  const [url, setUrl] = useState(link.url)
  const bad = !safeUrl(url)
  const save = () => {
    if (!bad && (label !== link.label || url !== link.url)) onSave({ label, url })
    onDone()
  }
  const field = 'h-9 w-full rounded-[10px] bg-bg px-2.5 text-[14.5px] outline-2 -outline-offset-2 outline-transparent focus:outline-primary'
  return (
    <div
      className="-mx-2.5 flex items-start gap-3 rounded-[14px] bg-current/[0.05] py-2 pr-2 pl-2"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) save()
      }}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Enter') save()
        if (e.key === 'Escape') onDone()
      }}
    >
      <SiteIcon url={bad ? link.url : url} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <input
          autoFocus
          aria-label="Link label"
          value={label}
          maxLength={LIMITS.listName}
          onChange={(e) => setLabel(e.target.value)}
          onFocus={(e) => e.target.select()}
          className={cn(field, 'font-semibold')}
        />
        <input
          aria-label="Link address"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className={cn(field, 'text-[13.5px] text-text-muted', bad && 'outline-primary')}
        />
        {bad && <p className="text-[12.5px] font-semibold text-primary">Only http and https links work here.</p>}
      </div>
    </div>
  )
}

/** One link per row: site tile, label, quiet domain. On hover the domain gives way to edit and remove. */
const Resources = ({ links, taskText, onAdd, onEdit, onRemove }: Props) => {
  const [draft, setDraft] = useState('')
  const [refused, setRefused] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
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
    if (id) setEditing(id)
  }

  return (
    <div className="flex flex-col">
      {links.map((link) =>
        editing === link.id ? (
          <LinkEditor key={link.id} link={link} onSave={(patch) => onEdit(link.id, patch)} onDone={() => setEditing(null)} />
        ) : (
          <div key={link.id} className={ROW}>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              title={link.url}
              className="flex min-w-0 flex-1 items-center gap-3 self-stretch"
            >
              <SiteIcon url={link.url} />
              <span className="truncate text-[15px] font-semibold group-hover:underline group-hover:underline-offset-3">{link.label}</span>
              <span className="ml-auto max-w-[45%] shrink-0 truncate pr-2 text-[13px] font-medium text-text-muted group-focus-within:hidden [@media(hover:hover)]:group-hover:hidden [@media(hover:none)]:hidden">
                {host(link.url)}
              </span>
            </a>
            <span className="hidden group-focus-within:flex [@media(hover:hover)]:group-hover:flex [@media(hover:none)]:flex">
              <RowAction label="Edit link" title="Edit" onClick={() => setEditing(link.id)}>
                <Pencil fill className="size-4.5" />
              </RowAction>
              <RowAction label="Remove link" title="Remove" onClick={() => onRemove(link.id)}>
                <X className="size-4.5" />
              </RowAction>
            </span>
          </div>
        ),
      )}
      {inText.map((href) => (
        <a key={href} href={href} target="_blank" rel="noopener noreferrer" className={ROW}>
          <SiteIcon url={href} />
          <span className="truncate text-[15px] font-semibold">{host(href)}</span>
          <span className="ml-auto pr-2 text-[13px] font-medium text-text-muted">in the task name</span>
        </a>
      ))}
      <label className={cn(ROW, 'text-text-muted')}>
        <span className="grid size-7.5 place-items-center">
          <Link2 className="size-5" />
        </span>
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
          className="min-w-0 flex-1 self-stretch bg-transparent text-[15px] font-medium text-text outline-none placeholder:text-text-muted"
        />
      </label>
      {refused && <p className="pl-10.5 text-[12.5px] font-semibold text-primary">Only http and https links work here.</p>}
    </div>
  )
}

export default Resources
