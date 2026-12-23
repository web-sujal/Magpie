'use client'

import type { ComponentProps } from 'react'
import { appLink } from '@/domain/tasks/links'

/**
 * A link out of Magpie, in a new tab. On Android a site with an app of its own opens in that app: a link opened by
 * an installed web app would otherwise always stay in the browser.
 */
const ExternalLink = ({ href, onClick, ...props }: ComponentProps<'a'> & { href: string }) => (
  <a
    {...props}
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    onClick={(e) => {
      onClick?.(e)
      const app = /android/i.test(navigator.userAgent) ? appLink(href) : null
      if (!app || e.defaultPrevented) return
      e.preventDefault()
      window.location.href = app
    }}
  />
)

export default ExternalLink
