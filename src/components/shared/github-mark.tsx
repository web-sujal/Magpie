import { siGithub } from 'simple-icons'

const GithubMark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
    <path d={siGithub.path} />
  </svg>
)

export default GithubMark
