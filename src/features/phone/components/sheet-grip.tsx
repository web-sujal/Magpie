/** The small bar that says a sheet can be dragged down. Tapping it closes too, for anyone who cannot drag. */
const SheetGrip = ({ onClose }: { onClose: () => void }) => (
  <button
    type="button"
    aria-label="Close"
    onClick={onClose}
    className="absolute top-0 left-1/2 z-10 grid h-6 w-24 -translate-x-1/2 place-items-center rounded-full active:shadow-none"
  >
    <span className="h-1 w-9 rounded-full bg-outline" />
  </button>
)

export default SheetGrip
