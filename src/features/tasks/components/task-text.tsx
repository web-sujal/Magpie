import { splitLinks } from '@/domain/tasks/links'

/** Task text with safe links. Links open in a new tab and never navigate the app. */
const TaskText = ({ text }: { text: string }) => (
  <>
    {splitLinks(text).map((part, i) =>
      part.kind === 'link' ? (
        <a
          key={i}
          href={part.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="underline decoration-current/40 underline-offset-2 hover:decoration-current"
        >
          {part.text}
        </a>
      ) : (
        <span key={i}>{part.text}</span>
      ),
    )}
  </>
)

export default TaskText
