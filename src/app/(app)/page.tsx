'use client'

import { applyTheme } from '@/lib/theme'

// Placeholder until the Days screen (TODO step 3). Shows the tokens, fonts and theme work.
const DaysPage = () => {
  const now = new Date()
  const month = now.toLocaleDateString(undefined, { month: 'long' })
  const weekday = now.toLocaleDateString(undefined, { weekday: 'long' })

  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 p-6">
      <h1 className="font-display text-[34px] font-extrabold leading-none">
        {month} <span className="text-primary">{now.getFullYear()}</span>
      </h1>
      <section className="rounded-(--radius-column) bg-today p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-14 place-items-center rounded-[20px_20px_20px_6px] bg-primary font-display text-[40px] font-extrabold text-on-primary">
            {now.getDate()}
          </span>
          <span className="text-[13px] font-semibold text-text-muted">{weekday}</span>
        </div>
        <p className="mt-6 text-[15px] font-medium text-text-muted">A quiet day.</p>
      </section>
      <div className="flex gap-1">
        {(['system', 'light', 'dark'] as const).map((t, i, all) => (
          <button
            key={t}
            onClick={() => applyTheme(t)}
            className={`h-11 flex-1 bg-secondary-container px-4 text-[13px] font-semibold capitalize text-on-secondary-container ${
              i === 0 ? 'rounded-l-full rounded-r-md' : i === all.length - 1 ? 'rounded-l-md rounded-r-full' : 'rounded-md'
            }`}
          >
            {t}
          </button>
        ))}
      </div>
    </main>
  )
}

export default DaysPage
