import { Suspense } from 'react'
import BrowserOnly from '@/lib/browser-only'

const Shell = () => <div className="min-h-dvh bg-bg" aria-busy="true" />

const AppLayout = ({ children }: LayoutProps<'/'>) => (
  <Suspense fallback={<Shell />}>
    <BrowserOnly>{children}</BrowserOnly>
  </Suspense>
)

export default AppLayout
