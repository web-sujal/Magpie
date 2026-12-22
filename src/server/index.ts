import 'server-only'
import { supabaseAuth } from './supabase/auth'
import { sendPush } from './push'
import { supabaseAnonymous, supabaseFromCookies } from './supabase/client'
import { supabaseDevices, supabaseReminders } from './supabase/reminders'
import { supabaseStore } from './supabase/store'

/** The only file that knows which adapter is in use. */
export const server = async () => {
  const client = await supabaseFromCookies()
  return { auth: supabaseAuth(client), store: supabaseStore(client), devices: supabaseDevices(client), push: sendPush }
}

/** For the timer's call, where nobody is signed in. `secret` is what lets it in, checked again by the database. */
export const reminderServer = (secret: string) => ({ reminders: supabaseReminders(supabaseAnonymous(), secret), push: sendPush })

export type * from './ports'
