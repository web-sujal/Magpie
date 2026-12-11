import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Account, AuthPort } from '../ports'

/** Sign-in by a 6-digit code sent by email. No passwords. */
export const supabaseAuth = (client: SupabaseClient): AuthPort => ({
  currentUser: async () => {
    const { data } = await client.auth.getUser()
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
    await client.auth.signOut()
  },
})
