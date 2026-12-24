import { Suspense } from 'react'
import Link from 'next/link'
import ExternalLink from '@/components/shared/external-link'
import GithubMark from '@/components/shared/github-mark'
import Logo from '@/components/shared/logo'
import BrowserOnly from '@/lib/browser-only'
import { REPO } from '@/lib/repo'
import { InstallButton, StartButton } from './actions'
import { LeavingBird } from './bird'
import TryIt from './try-it'

const Hero = () => (
  <section className="overflow-x-clip bg-brand px-5 pb-24 text-on-brand sm:px-10 lg:pb-32">
    <div className="mx-auto max-w-[1240px]">
      <header className="flex h-20 items-center justify-between">
        <span className="flex items-center gap-2.5 font-display text-[24px] font-extrabold tracking-[-0.02em]">
          <Logo className="h-9 [&_circle]:fill-current" />
          Magpie
        </span>
        <div className="flex items-center gap-2">
          <ExternalLink
            href={REPO}
            aria-label="Magpie on GitHub"
            className="grid size-11 place-items-center rounded-[22px] bg-black/18 transition-morph hover:rounded-[14px] focus-visible:outline-current max-[350px]:hidden"
          >
            <GithubMark className="size-5.5" />
          </ExternalLink>
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-[22px] bg-black/18 px-5 text-[15px] font-bold transition-morph hover:rounded-[14px] focus-visible:outline-current max-sm:px-4"
          >
            <span>Open Magpie</span>
          </Link>
        </div>
      </header>

      <h1 className="pt-6 font-display text-[clamp(56px,8.1vw,104px)] leading-[0.92] font-extrabold tracking-[-0.035em] lg:pt-3">
        Type it how you’d say it.
      </h1>
      <div className="relative pt-5 pb-9 max-sm:pb-22 lg:pt-6 lg:pb-10">
        <p className="max-w-[40ch] text-[18px] leading-[1.45] font-medium text-pretty lg:text-[20px]">
          Magpie is a calm daily planner. Write a task in your own words and it lands on the right day, at the right time.
        </p>
        <div className="mt-6 flex flex-wrap gap-2.5">
          <StartButton />
          <InstallButton />
        </div>
        {/* On its way to the field below. */}
        <LeavingBird className="absolute right-2 bottom-2 z-10 w-18 sm:right-6 sm:bottom-0 sm:w-44 lg:w-56" />
      </div>

      <Suspense fallback={<div className="h-[440px]" />}>
        <BrowserOnly>
          <TryIt />
        </BrowserOnly>
      </Suspense>
    </div>
  </section>
)

export default Hero
