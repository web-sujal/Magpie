'use client'

import { ArrowRight, Chat, Star, ChevronLeft } from '@/components/icons'
import ExternalLink from '@/components/shared/external-link'
import GithubMark from '@/components/shared/github-mark'
import Logo from '@/components/shared/logo'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Switch from '@/components/shared/switch'
import AccountSection from '@/features/account/components/account-section'
import { useState, type ReactNode } from 'react'
import type { DetailsPosition } from '@/features/details/components/details-panel'
import RemindersSection from '@/features/reminders/components/reminders-section'
import { NAV, useNavItems } from '@/features/shell/nav'
import { usePhone } from '@/features/shell/hooks/useMedia'
import { cn } from '@/lib/cn'
import { feedback, feedbackOn, setFeedback } from '@/lib/feedback'
import { FEEDBACK, REPO } from '@/lib/repo'
import type { Theme } from '@/lib/theme'
import { useUnseenNews } from '@/features/whats-new/hooks/useNews'
import ResetData from './reset-data'
import RestoreData from './restore-data'
import { useExport } from '../hooks/useExport'
import { useSetting } from '../hooks/useSetting'
import { useTheme } from '../hooks/useTheme'

const Section = ({ id, title, className, children }: { id?: string; title: string; className?: string; children: ReactNode }) => (
  <section id={id} className={cn('scroll-mt-4 rounded-list bg-surface-low p-5', className)}>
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
  <div role="radiogroup" aria-label={label} className="choices flex flex-wrap gap-1.5">
    {options.map((o) => (
      <button
        key={o.key}
        type="button"
        role="radio"
        aria-checked={value === o.key}
        onClick={() => onChange(o.key)}
        className={cn(
          'h-11 rounded-[22px] px-4.5 text-[14px] font-bold transition-morph active:rounded-[14px]',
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
      <Switch
        on={on}
        onChange={(next) => {
          setOn(next)
          setFeedback(kind, next)
          if (next) feedback('done')
        }}
      />
    </label>
  )
}

const ABOUT_ROW =
  'group -mx-2 flex min-h-14 items-center gap-3 rounded-row px-2 transition-morph hover:bg-surface-high active:bg-surface-high'

const AboutText = ({ label, hint }: { label: string; hint: string }) => (
  <>
    <span className="flex-1">
      <span className="block text-[15px] font-semibold">{label}</span>
      <span className="block text-[13px] text-text-muted">{hint}</span>
    </span>
    <ArrowRight className="size-5 text-text-muted transition-transform duration-160 ease-out group-hover:translate-x-0.5" />
  </>
)

/** Account, dock items, theme and details position. Plain words; later options go here too. */
const SettingsPage = () => {
  const { choice, setTheme } = useTheme()
  const [position, setPosition] = useSetting<DetailsPosition>('detailsPosition', 'right')
  const { isOn, toggle } = useNavItems()
  const download = useExport()
  const phone = usePhone()
  const router = useRouter()
  const unseen = useUnseenNews()

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4.5 pt-[max(12px,env(safe-area-inset-top))] pb-40 md:px-0 md:pt-0 phone:animate-rise phone:px-2.5 phone:pt-[max(10px,env(safe-area-inset-top))] phone:pb-[calc(24px+env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <header className="flex items-center gap-2">
          <Link
            href="/"
            aria-label="Back"
            onClick={(e) => {
              // On the phone this and the back button are the same thing: where you came from.
              if (!phone || !(window as { navigation?: { canGoBack: boolean } }).navigation?.canGoBack) return
              e.preventDefault()
              router.back()
            }}
            className="grid size-11 place-items-center rounded-full hover:bg-surface-high phone:-ml-3 phone:size-12"
          >
            <ChevronLeft className="size-5 phone:size-6" />
          </Link>
          <h1 className="font-display text-[30px] font-extrabold tracking-tight">Settings</h1>
        </header>

        <Section title="Account">
          <AccountSection />
        </Section>

        <Section id="reminders" title="Reminders">
          <RemindersSection />
        </Section>

        <Section title={phone ? 'Dock' : 'Dock and rail'}>
          <div className="flex flex-col gap-1">
            {NAV.map(({ key, label, icon: Icon }) => {
              return (
                <label key={key} className="flex h-12 items-center gap-3">
                  <Icon className="size-5 text-text-muted" />
                  <span className="flex-1 text-[15px] font-semibold">{label}</span>
                  <Switch on={isOn(key)} disabled={key === 'days'} onChange={(on) => toggle(key, on)} />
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

        <Section title="Details panel" className="phone:hidden">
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
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void download()}
              className="h-11 rounded-full bg-surface-high px-5 text-[14px] font-bold hover:bg-surface-highest"
            >
              Download everything
            </button>
            <RestoreData />
            <ResetData />
          </div>
        </Section>

        <Section title="About">
          <div className="flex flex-col gap-1">
            <Link href="/whats-new" className={ABOUT_ROW}>
              <span className="relative">
                <Star className="size-6" />
                {unseen && <span className="absolute -top-0.5 -right-1 size-2.5 rounded-full bg-primary ring-2 ring-surface-low" />}
              </span>
              <AboutText label="What’s new" hint="What changed lately, and how to use it." />
            </Link>
            <Link href="/landing-page" className={ABOUT_ROW}>
              <Logo className="w-6 text-secondary" />
              <AboutText label="What Magpie can do" hint="The tour, with everything to try." />
            </Link>
            <ExternalLink href={FEEDBACK} className={ABOUT_ROW}>
              <Chat className="size-6" />
              <AboutText label="Tell me what’s annoying" hint="Or what’s missing. Opens on GitHub." />
            </ExternalLink>
            <ExternalLink href={REPO} className={ABOUT_ROW}>
              <GithubMark className="size-6" />
              <AboutText label="Magpie on GitHub" hint="Open source. Leave a star if you like it." />
            </ExternalLink>
          </div>
        </Section>
      </div>
    </div>
  )
}

export default SettingsPage
