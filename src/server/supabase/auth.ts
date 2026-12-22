import 'server-only'
import { isAuthApiError, isAuthSessionMissingError, type SupabaseClient } from '@supabase/supabase-js'
import type { Account, AuthPort } from '../ports'

/** The auth server said no to this session. Anything else (network, rate limit, outage) says nothing about it. */
const sessionIsGone = (error: unknown) =>
  isAuthSessionMissingError(error) || (isAuthApiError(error) && error.status >= 400 && error.status < 500 && error.status !== 429)

/** Sign-in by a 6-digit code sent by email. No passwords. */
export const supabaseAuth = (client: SupabaseClient): AuthPort => ({
  currentUser: async () => {
    const { data, error } = await client.auth.getUser()
    if (error && !sessionIsGone(error)) throw error
    return data.user ? { id: data.user.id, email: data.user.email ?? '' } : null
  },
  sendCode: async (email) => {
    const { error } = await client.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })
    if (error) throw error
  },
  verifyCode: async (email, code) => {
    const { data, error } = await client.auth.verifyOtp({ email, token: code, type: 'email' })
    if (error || !data.user) throw error ?? new Error('No user')
    return { id: data.user.id, email: data.user.email ?? email } satisfies Account
  },
  signOut: async () => {
    // This device only: the default would end the session on every other device too.
    await client.auth.signOut({ scope: 'local' })
  },
})
