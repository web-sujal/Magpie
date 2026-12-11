import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

/** A Supabase client acting as the signed-in user (session in cookies), so row-level security applies. */
export const supabaseFromCookies = async () => {
  const jar = await cookies()
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) jar.set(name, value, options)
        } catch {
          // Called where cookies are read-only; the next request refreshes them.
        }
      },
    },
  })
}
