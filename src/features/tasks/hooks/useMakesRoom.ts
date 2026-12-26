import { useSortable, type UseSortableArguments } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

/** The gap-0.5 between rows. */
export const ROW_GAP = 2

type Props = Pick<UseSortableArguments, 'id' | 'data' | 'disabled'> & {
  /** Room held open above this row for one just dropped here from another list. */
  pushed: number
}

/** A draggable row in a column of them. Makes room for the one being dragged, from its own column or another. */
export const useMakesRoom = ({ id, data, disabled, pushed }: Props) => {
  const { setNodeRef, listeners, transform, transition, isDragging, active, activeIndex, overIndex, index } = useSortable({
    id,
    data,
    disabled,
  })
  // dnd-kit only makes room within one list; a visitor from another opens its gap here.
  const visiting = active !== null && activeIndex < 0
  const room = visiting && overIndex >= 0 && index >= overIndex ? (active.rect.current.initial?.height ?? 0) + ROW_GAP : pushed
  return {
    ref: setNodeRef,
    listeners,
    isDragging,
    style: {
      transform: room ? `translateY(${room}px)` : CSS.Translate.toString(transform),
      transition: visiting ? 'transform 160ms var(--ease-out)' : transition,
    },
  }
}
