'use server'

import { z } from 'zod'
import type { Account } from '@/server/ports'
import { server } from '@/server'

export type Result<T = void> = { ok: true; value: T } | { ok: false; error: 'invalid' | 'wrong-code' | 'too-many' | 'failed' }

const email = z.email().max(254)
const code = z.string().regex(/^\d{6}$/)

const reason = (error: unknown): 'too-many' | 'wrong-code' | 'failed' => {
  const status = (error as { status?: number })?.status
  const name = (error as { code?: string })?.code ?? ''
  if (status === 429 || name.includes('rate_limit')) return 'too-many'
  if (name.includes('otp_expired') || name.includes('invalid')) return 'wrong-code'
  return 'failed'
}

export const currentAccount = async (): Promise<Account | null> => (await server()).auth.currentUser()

export const sendCode = async (input: string): Promise<Result> => {
  const parsed = email.safeParse(input.trim().toLowerCase())
  if (!parsed.success) return { ok: false, error: 'invalid' }
  try {
    await (await server()).auth.sendCode(parsed.data)
    return { ok: true, value: undefined }
  } catch (error) {
    const r = reason(error)
    return { ok: false, error: r === 'too-many' ? 'too-many' : 'failed' }
  }
}

export const verifyCode = async (address: string, token: string): Promise<Result<Account>> => {
  const e = email.safeParse(address.trim().toLowerCase())
  const c = code.safeParse(token.replace(/\s/g, ''))
  if (!e.success || !c.success) return { ok: false, error: 'invalid' }
  try {
    return { ok: true, value: await (await server()).auth.verifyCode(e.data, c.data) }
  } catch (error) {
    const r = reason(error)
    return { ok: false, error: r === 'too-many' ? 'too-many' : 'wrong-code' }
  }
}

export const signOut = async () => (await server()).auth.signOut()
