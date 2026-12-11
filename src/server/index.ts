import 'server-only'
import { supabaseAuth } from './supabase/auth'
import { supabaseFromCookies } from './supabase/client'
import { supabaseStore } from './supabase/store'

/** The only file that knows which adapter is in use. */
export const server = async () => {
  const client = await supabaseFromCookies()
  return { auth: supabaseAuth(client), store: supabaseStore(client) }
}

export type * from './ports'
