'use client'

import TimeField from '@/components/shared/time-field'
import type { Day } from '@/domain/dates/dates'
import { timeLabel, type Time } from '@/domain/dates/time'
import ChoiceChips, { PLAIN } from './choice-chips'

const QUICK = ['09:00', '13:00', '17:00', '20:00'].map((t) => ({ ...PLAIN, value: t, label: timeLabel(t) }))

type Props = { value: Time | null; day: Day | null; repeats: boolean; phone: boolean; onChange: (time: Time | null) => void }

/** A few usual times, or any exact one. */
const TimeEditor = ({ value, day, repeats, phone, onChange }: Props) => {
  if (!day) return <p className="text-[13.5px] text-text-muted">Put it on a day to be reminded.</p>
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1.5 phone:flex-col phone:items-stretch">
        <ChoiceChips label="Usual times" items={QUICK} value={value} onChange={onChange} />
        <TimeField
          label="Exact time"
          value={value}
          native={phone}
          onChange={onChange}
          className="h-9 text-[13px] phone:h-12 phone:w-full phone:px-5 phone:text-[15px]"
        />
      </div>
      {repeats && <p className="text-[13px] text-text-muted">Changes this one and later ones.</p>}
      {value && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="self-start text-[13px] font-bold text-primary phone:-my-1 phone:min-h-12 phone:text-[14px]"
        >
          Remove the time
        </button>
      )}
    </div>
  )
}

export default TimeEditor
