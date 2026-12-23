'use client'

import type { Selection } from '@/features/shell/store'
import { useMoveTo } from '@/features/tasks/hooks/useMoveTo'
import BottomSheet from './bottom-sheet'
import PlacePicker from './place-picker'

/** Where the selected task should go. */
const MoveSheet = ({ selection, onClose }: { selection: Selection; onClose: () => void }) => {
  const moveTo = useMoveTo()
  return (
    <BottomSheet label="Move to" onClose={onClose}>
      {(dismiss) => (
        <>
          <h1 className="px-6 pt-1 pb-4 font-display text-[22px] font-extrabold tracking-tight">Move to</h1>
          <PlacePicker here={selection.place} onPick={(place, name) => dismiss(() => void moveTo(place, name))} />
        </>
      )}
    </BottomSheet>
  )
}

export default MoveSheet
