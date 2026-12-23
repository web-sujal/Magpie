import { Suspense } from 'react'
import AppFrame from '@/features/shell/components/app-frame'
import BrowserOnly from '@/lib/browser-only'

const Shell = () => <div className="min-h-dvh bg-bg" aria-busy="true" />

const AppLayout = ({ children }: LayoutProps<'/'>) => (
  <Suspense fallback={<Shell />}>
    <BrowserOnly>
      <AppFrame>{children}</AppFrame>
    </BrowserOnly>
  </Suspense>
)

export default AppLayout
