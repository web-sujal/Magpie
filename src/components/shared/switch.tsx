import { cn } from '@/lib/cn'

/** An M3 switch on a hidden checkbox, so it stays a real form control. Goes inside a <label>. */
const Switch = ({ on, disabled, onChange }: { on: boolean; disabled?: boolean; onChange: (on: boolean) => void }) => (
  <>
    <input
      type="checkbox"
      role="switch"
      checked={on}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      className="peer sr-only"
    />
    <span
      aria-hidden
      className={cn(
        'relative h-8 w-13 shrink-0 rounded-full transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-primary',
        on ? 'bg-primary' : 'bg-surface-highest',
        disabled && 'opacity-50',
      )}
    >
      <span
        className={cn('absolute top-1 left-1 size-6 rounded-full bg-bg transition-transform duration-160 ease-out', on && 'translate-x-5')}
      />
    </span>
  </>
)

export default Switch
