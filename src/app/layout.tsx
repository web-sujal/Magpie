import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque, Hanken_Grotesk } from 'next/font/google'
import { themeScript } from '@/lib/theme'
import './globals.css'

// next/font downloads these at build time and serves them from our own origin,
// so they work offline.
const bricolage = Bricolage_Grotesque({ variable: '--font-bricolage', subsets: ['latin'] })
const hanken = Hanken_Grotesk({ variable: '--font-hanken', subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Magpie',
  description: 'A calm daily planner.',
  icons: { apple: '/icons/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'Magpie', statusBarStyle: 'default' },
}

export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fbf8f3' },
    { media: '(prefers-color-scheme: dark)', color: '#141311' },
  ],
}

const RootLayout = ({ children }: LayoutProps<'/'>) => (
  <html lang="en" className={`${bricolage.variable} ${hanken.variable}`} suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{ __html: themeScript }} />
    </head>
    <body className="min-h-dvh">{children}</body>
  </html>
)

export default RootLayout
