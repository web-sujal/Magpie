import { Star } from '@/components/icons'
import ExternalLink from '@/components/shared/external-link'
import GithubMark from '@/components/shared/github-mark'
import { REPO } from '@/lib/repo'

/** The code is open; the one thing asked for in return is a star. The whole card is the link. */
const StarUs = () => (
  <ExternalLink
    href={REPO}
    className="group relative mt-5 flex flex-col gap-8 overflow-clip rounded-[28px] bg-[#1c1b18] p-6 text-[#fbf8f3] focus-visible:outline-current sm:p-9 lg:flex-row lg:items-end lg:justify-between lg:p-11"
  >
    <GithubMark className="pointer-events-none absolute -right-10 -bottom-16 size-64 text-white/6 lg:right-52 lg:-bottom-24 lg:size-96" />
    <span className="relative">
      <span className="block font-display text-[clamp(34px,4.4vw,56px)] leading-none font-extrabold tracking-[-0.025em] text-balance">
        Built in the open.
      </span>
      <span className="mt-4 block max-w-[40ch] text-[17px] leading-[1.45] font-medium text-pretty lg:text-[19px]">
        All of Magpie’s code is on GitHub, free to read and make your own. If it makes your days a little lighter, give it a star.
      </span>
    </span>
    <span className="relative inline-flex h-14 shrink-0 items-center gap-2.5 self-start rounded-[28px] bg-[#ffe08a] pr-7 pl-5 text-[17px] font-bold whitespace-nowrap text-[#3a2a00] transition-morph group-hover:rounded-[18px] group-active:rounded-[16px] lg:self-end">
      <span className="relative size-7 transition-transform duration-300 ease-spring group-hover:scale-115 group-hover:rotate-72">
        <Star className="absolute inset-0 size-7" />
        <Star fill className="absolute inset-0 size-7 opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
      </span>
      Star on GitHub
    </span>
  </ExternalLink>
)

export default StarUs
