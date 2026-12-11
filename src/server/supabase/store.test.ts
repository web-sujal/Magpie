// @vitest-environment node
import { createClient } from '@supabase/supabase-js'
import { describe, it } from 'vitest'
import { storeContract, type Tenant } from '../store.contract'
import { supabaseStore } from './store'

const url = process.env.SUPABASE_TEST_URL
const anon = process.env.SUPABASE_TEST_ANON_KEY
const service = process.env.SUPABASE_TEST_SERVICE_KEY

/** A fresh confirmed user on the local stack, signed in. */
const tenant = async (): Promise<Tenant> => {
  const admin = createClient(url!, service!, { auth: { persistSession: false } })
  const email = `contract-${crypto.randomUUID()}@example.test`
  const password = crypto.randomUUID()
  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
  if (error) throw error
  const client = createClient(url!, anon!, { auth: { persistSession: false } })
  const { data, error: signInError } = await client.auth.signInWithPassword({ email, password })
  if (signInError) throw signInError
  return { store: supabaseStore(client), userId: data.user.id }
}

if (url && anon && service) storeContract('Supabase (local)', async () => [await tenant(), await tenant()])
else describe.skip('StorePort contract: Supabase (local)', () => it('needs `pnpm test:contract` with the local stack running'))
