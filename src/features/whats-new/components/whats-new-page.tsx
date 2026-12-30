'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { ChevronLeft } from '@/components/icons'
import ExternalLink from '@/components/shared/external-link'
import { db } from '@/data'
import { setSetting } from '@/data/commands/settings'
import { usePhone } from '@/features/shell/hooks/useMedia'
import { cn } from '@/lib/cn'
import { REPO } from '@/lib/repo'
import { useUnseenNews } from '../hooks/useNews'
import { LATEST } from '../news'
import { NEWS } from './news-items'

/** What changed lately and how to use it: a picture and a sentence or two each, for the device it is read on. */
const WhatsNewPage = () => {
  const phone = usePhone()
  const router = useRouter()
  const unseen = useUnseenNews()
  useEffect(() => {
    if (unseen) void setSetting(db, 'newsSeen', LATEST)
  }, [unseen])

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4.5 pb-20 phone:animate-rise phone:px-2.5 phone:pt-[max(10px,env(safe-area-inset-top))] phone:pb-[calc(32px+env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-xl">
        <header className="flex items-center gap-2">
          <Link
            href="/settings"
            aria-label="Back"
            onClick={(e) => {
              // Where you came from: Settings, or the page the message was on.
              if (!(window as { navigation?: { canGoBack: boolean } }).navigation?.canGoBack) return
              e.preventDefault()
              router.back()
            }}
            className="grid size-11 place-items-center rounded-full hover:bg-surface-high phone:-ml-3 phone:size-12"
          >
            <ChevronLeft className="size-5 phone:size-6" />
          </Link>
          <h1 className="font-display text-[30px] font-extrabold tracking-tight">What’s new</h1>
        </header>
        {NEWS.map(({ id, title, laptop, phone: onPhone, tone, picture }) => (
          <section key={id} className="mt-4 mb-9">
            <div aria-hidden className={cn('flex min-h-44 items-center justify-center gap-4 rounded-column p-6', tone)}>
              {picture(phone)}
            </div>
            <h2 className="mt-4 px-2 font-display text-[21px] leading-7 font-extrabold tracking-tight">{title}</h2>
            <p className="mt-1 px-2 text-[15.5px] leading-7 text-text-muted">{phone ? onPhone : laptop}</p>
          </section>
        ))}
        <ExternalLink
          href={`${REPO}/releases`}
          className="ml-2 inline-flex min-h-11 items-center text-[14.5px] font-bold underline decoration-outline-faint decoration-2 underline-offset-4 hover:decoration-current"
        >
          Every change, on GitHub
        </ExternalLink>
      </div>
    </div>
  )
}

export default WhatsNewPage
