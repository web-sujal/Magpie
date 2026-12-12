'use client'

import { ChevronLeft } from '@/components/icons'
import Link from 'next/link'
import AccountSection from '@/features/account/components/account-section'
import { useState, type ReactNode } from 'react'
import type { DetailsPosition } from '@/features/details/components/details-panel'
import { NAV, useNavItems } from '@/features/shell/nav'
import { cn } from '@/lib/cn'
import { feedback, feedbackOn, setFeedback } from '@/lib/feedback'
import type { Theme } from '@/lib/theme'
import { useExport } from '../hooks/useExport'
import { useSetting } from '../hooks/useSetting'
import { useTheme } from '../hooks/useTheme'

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="rounded-list bg-surface-low p-5">
    <h2 className="mb-3 font-display text-[18px] font-extrabold">{title}</h2>
    {children}
  </section>
)

const Choice = <T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { key: T; label: string }[]
  onChange: (v: T) => void
}) => (
  <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
    {options.map((o) => (
      <button
        key={o.key}
        type="button"
        role="radio"
        aria-checked={value === o.key}
        onClick={() => onChange(o.key)}
        className={cn(
          'h-11 rounded-full px-4.5 text-[14px] font-bold transition-[border-radius,background-color] duration-350 ease-spring active:rounded-[14px]',
          value === o.key ? 'bg-primary text-on-primary' : 'bg-surface-high hover:bg-surface-highest',
        )}
      >
        {o.label}
      </button>
    ))}
  </div>
)

/** A switch row kept on this device: sound and vibration are a matter of where you use it. */
const DeviceSwitch = ({ kind, label, hint }: { kind: 'sound' | 'haptics'; label: string; hint: string }) => {
  const [on, setOn] = useState(() => feedbackOn(kind))
  return (
    <label className="flex min-h-12 items-center gap-3">
      <span className="flex-1">
        <span className="block text-[15px] font-semibold">{label}</span>
        <span className="block text-[13px] text-text-muted">{hint}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={on}
        onChange={(e) => {
          setOn(e.target.checked)
          setFeedback(kind, e.target.checked)
          if (e.target.checked) feedback('done')
        }}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={cn(
          'relative h-8 w-13 shrink-0 rounded-full transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-primary',
          on ? 'bg-primary' : 'bg-surface-highest',
        )}
      >
        <span
          className={cn('absolute top-1 size-6 rounded-full bg-bg transition-[left] duration-300 ease-spring', on ? 'left-6' : 'left-1')}
        />
      </span>
    </label>
  )
}

/** Account, dock items, theme and details position. Plain words; later options go here too. */
const SettingsPage = () => {
  const { choice, setTheme } = useTheme()
  const [position, setPosition] = useSetting<DetailsPosition>('detailsPosition', 'right')
  const { dock, setDock } = useNavItems()
  const download = useExport()

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4.5 pt-[max(12px,env(safe-area-inset-top))] pb-40 md:px-0 md:pt-0">
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <header className="flex items-center gap-2">
          <Link href="/" aria-label="Back" className="grid size-11 place-items-center rounded-full hover:bg-surface-high">
            <ChevronLeft className="size-5" />
          </Link>
          <h1 className="font-display text-[30px] font-extrabold tracking-tight">Settings</h1>
        </header>

        <Section title="Account">
          <AccountSection />
        </Section>

        <Section title="Dock and rail">
          <div className="flex flex-col gap-1">
            {NAV.map(({ key, label, icon: Icon }) => {
              const fixed = key === 'days'
              const on = fixed || dock.includes(key)
              return (
                <label key={key} className="flex h-12 items-center gap-3">
                  <Icon className="size-5 text-text-muted" />
                  <span className="flex-1 text-[15px] font-semibold">{label}</span>
                  <input
                    type="checkbox"
                    role="switch"
                    checked={on}
                    disabled={fixed}
                    onChange={(e) => setDock(e.target.checked ? [...dock, key] : dock.filter((d) => d !== key))}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden
                    className={cn(
                      'relative h-8 w-13 rounded-full transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-primary',
                      on ? 'bg-primary' : 'bg-surface-highest',
                      fixed && 'opacity-50',
                    )}
                  >
                    <span
                      className={cn(
                        'absolute top-1 size-6 rounded-full bg-bg transition-[left] duration-300 ease-spring',
                        on ? 'left-6' : 'left-1',
                      )}
                    />
                  </span>
                </label>
              )
            })}
          </div>
          <p className="mt-2 text-[13px] text-text-muted">Switching one off only hides it.</p>
        </Section>

        <Section title="Sound and vibration">
          <div className="flex flex-col gap-2">
            <DeviceSwitch kind="sound" label="Sounds" hint="A soft note when you tick, add or delete." />
            <DeviceSwitch kind="haptics" label="Vibration" hint="A light tap on Android phones." />
          </div>
        </Section>

        <Section title="Theme">
          <Choice<Theme>
            label="Theme"
            value={choice}
            onChange={setTheme}
            options={[
              { key: 'system', label: 'System' },
              { key: 'light', label: 'Light' },
              { key: 'dark', label: 'Dark' },
            ]}
          />
        </Section>

        <Section title="Details panel">
          <Choice<DetailsPosition>
            label="Details position"
            value={position}
            onChange={setPosition}
            options={[
              { key: 'right', label: 'Right' },
              { key: 'left', label: 'Left' },
              { key: 'centre', label: 'Centre' },
            ]}
          />
          <p className="mt-2 text-[13px] text-text-muted">On the phone it is always a sheet from the bottom.</p>
        </Section>
        <Section title="Your data">
          <p className="mb-3 text-[14.5px] text-text-muted">Everything you have written, in one file you can keep. It is yours.</p>
          <button
            type="button"
            onClick={() => void download()}
            className="h-11 rounded-full bg-surface-high px-5 text-[14px] font-bold hover:bg-surface-highest"
          >
            Download everything
          </button>
        </Section>
      </div>
    </div>
  )
}

export default SettingsPage
