import ExternalLink from '@/components/shared/external-link'
import { splitLinks } from '@/domain/tasks/links'

/** Task text with safe links. Links open in a new tab and never navigate the app. */
const TaskText = ({ text }: { text: string }) => (
  <>
    {splitLinks(text).map((part, i) =>
      part.kind === 'link' ? (
        <ExternalLink
          key={i}
          href={part.href}
          onClick={(e) => e.stopPropagation()}
          className="underline decoration-current/40 underline-offset-2 hover:decoration-current"
        >
          {part.text}
        </ExternalLink>
      ) : (
        <span key={i} className="whitespace-pre-line">
          {part.text}
        </span>
      ),
    )}
  </>
)

export default TaskText
