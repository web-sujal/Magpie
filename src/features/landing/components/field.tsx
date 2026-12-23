import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** A full-width colour field with the page's margins. The extra bottom padding is what the next one covers. */
const Field = ({ id, className, children }: { id?: string; className: string; children: ReactNode }) => (
  <section
    id={id}
    className={cn('relative -mt-10 rounded-t-[40px] px-5 pt-20 pb-30 sm:px-10 lg:-mt-14 lg:rounded-t-[56px] lg:pt-28 lg:pb-42', className)}
  >
    <div className="mx-auto max-w-[1240px]">{children}</div>
  </section>
)

export const Heading = ({ children, className }: { children: ReactNode; className?: string }) => (
  <h2 className={cn('font-display text-[clamp(42px,6vw,80px)] leading-[0.96] font-extrabold tracking-[-0.03em] text-balance', className)}>
    {children}
  </h2>
)

export const Lead = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={cn('max-w-[38ch] text-[18px] leading-[1.45] font-medium text-pretty lg:text-[20px]', className)}>{children}</p>
)

export default Field
