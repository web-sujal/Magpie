'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/cn'
import CodeSlots from './code-slots'
import Profile from './profile'
import { useAccount, useAccountActions } from '../hooks/useAccount'
import { readPendingCode, savePendingCode } from '../pending-code'
import { syncEngine, useSyncStatus } from '../hooks/useSync'

const ERRORS = {
  invalid: 'That doesn’t look quite right. Check it and try again.',
  'wrong-code': 'That code didn’t work. Check it, or send a new one.',
  'too-many': 'Too many tries. Wait a minute, then try again.',
  failed: 'Couldn’t reach the server. Check your connection and try again.',
} as const

const ago = (t: number | null) => {
  if (!t) return ''
  const s = Math.round((Date.now() - t) / 1000)
  return s < 60
    ? 'just now'
    : s < 3600
      ? `${Math.round(s / 60)} min ago`
      : new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

const Button = ({ primary, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean }) => (
  <button
    type="button"
    {...props}
    className={cn(
      'h-11 shrink-0 rounded-[22px] px-5 text-[14px] font-bold whitespace-nowrap transition-morph active:rounded-[14px] disabled:opacity-50',
      primary ? 'bg-primary text-on-primary' : 'bg-surface-high hover:bg-surface-highest',
      className,
    )}
  />
)

const input = 'h-12 w-full rounded-2xl bg-surface-high px-4 text-[16px] font-medium outline-none focus:ring-2 focus:ring-primary'

/** `again`: the address of an account whose session ended. */
const SignIn = ({ again }: { again?: string }) => {
  const actions = useAccountActions()
  const [pending] = useState(() => readPendingCode())
  const [email, setEmail] = useState(pending?.email ?? again ?? '')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'email' | 'code'>(pending ? 'code' : 'email')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<keyof typeof ERRORS | null>(null)
  const [wait, setWait] = useState(() => (pending ? Math.max(0, 60 - Math.floor((Date.now() - pending.sentAt) / 1000)) : 0))

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  const send = async () => {
    setBusy(true)
    setError(null)
    const r = await actions.sendCode(email).catch(() => ({ ok: false, error: 'failed' }) as const)
    setBusy(false)
    if (!r.ok) return setError(r.error)
    savePendingCode({ email, sentAt: Date.now() })
    setCode('')
    setStep('code')
    setWait(60)
  }

  const verify = async (value = code) => {
    setBusy(true)
    setError(null)
    const r = await actions.verify(email, value).catch(() => ({ ok: false, error: 'failed' }) as const)
    setBusy(false)
    if (r.ok) savePendingCode(null)
    else setError(r.error)
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[14.5px] text-text-muted">
        {again !== undefined
          ? 'You were signed out on the server. Sign in again and your waiting changes will go up.'
          : 'Sign in to keep your days on your phone and laptop. No password: we email you a code.'}
      </p>
      {step === 'email' ? (
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault()
            void send()
          }}
        >
          <input
            className={input}
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            aria-label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Button primary type="submit" disabled={busy || !email}>
            {busy ? 'Sending…' : 'Send code'}
          </Button>
        </form>
      ) : (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void verify()
          }}
        >
          <p className="text-[14.5px]">
            We sent a 6-digit code to <b>{email}</b>. It works for 10 minutes.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <CodeSlots
              value={code}
              disabled={busy}
              onChange={(v) => {
                setCode(v)
                if (v.length === 6) void verify(v)
              }}
            />
            <Button primary type="submit" disabled={busy || code.length !== 6}>
              {busy ? 'Checking…' : 'Sign in'}
            </Button>
          </div>
          <div className="flex gap-4 text-[13.5px] font-bold">
            <button type="button" disabled={wait > 0 || busy} onClick={() => void send()} className="text-primary disabled:text-text-muted">
              {wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}
            </button>
            <button
              type="button"
              onClick={() => {
                savePendingCode(null)
                setStep('email')
                setCode('')
                setError(null)
              }}
              className="text-text-muted"
            >
              Use a different email
            </button>
          </div>
        </form>
      )}
      {error && (
        <p role="alert" className="text-[13.5px] font-semibold text-primary">
          {ERRORS[error]}
        </p>
      )}
    </div>
  )
}

const STATUS = {
  idle: (t: number | null) => (t ? `Synced ${ago(t)}` : 'Up to date'),
  syncing: () => 'Syncing…',
  offline: () => 'Offline. Your changes wait on this device.',
  error: () => 'Couldn’t reach the server. Trying again soon.',
  'signed-out': () => '',
}

/** Signed out: sign in with an emailed code. Signed in: sync status, export and sign-out. */
const AccountSection = () => {
  const account = useAccount()
  const status = useSyncStatus()
  const actions = useAccountActions()
  const [leaving, setLeaving] = useState<'idle' | 'busy' | 'unsent'>('idle')

  if (account === undefined) return null
  if (!account || status.state === 'signed-out')
    return (
      <div className="flex flex-col gap-5">
        <Profile />
        <SignIn again={account?.email} />
      </div>
    )

  return (
    <div className="flex flex-col gap-3">
      <Profile />
      <div>
        <p className="text-[15px] font-semibold">{account.email}</p>
        <p className="text-[13.5px] text-text-muted" aria-live="polite">
          {STATUS[status.state](status.lastSynced)}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void syncEngine().sync()} disabled={status.state === 'syncing'}>
          Sync now
        </Button>
        <Button
          disabled={leaving === 'busy'}
          onClick={async () => {
            setLeaving('busy')
            const r = await actions.signOut()
            if (!r.ok) setLeaving('unsent')
          }}
        >
          {leaving === 'busy' ? 'Signing out…' : 'Sign out'}
        </Button>
      </div>
      {leaving === 'unsent' && (
        <p role="alert" className="text-[13.5px] font-semibold text-primary">
          Some changes haven’t reached the server yet, so you’re still signed in. Try again when you’re online.
        </p>
      )}
    </div>
  )
}

export default AccountSection
