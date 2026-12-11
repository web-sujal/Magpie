-- Supabase-only parts. Swapping to plain Postgres means rewriting only this file.

do $$
declare t text;
begin
  foreach t in array magpie_synced_tables() || array['sync_counters'] loop
    execute format('alter table public.%I add foreign key (user_id) references auth.users (id) on delete cascade', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy own_rows on public.%I for all to authenticated
                    using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update on public.%I to authenticated', t);
  end loop;
end
$$;

-- Every function runs as the caller (security invoker), so row-level security
-- applies inside them too: passing another user's id reads nothing and every
-- write is rejected. The wrappers below just fill in the caller's id.
create function magpie_push(p_changes jsonb) returns jsonb
language plpgsql set search_path = public, pg_temp as $$
begin
  return magpie_apply((select auth.uid()), p_changes);
end
$$;

create function magpie_pull_mine(p_since bigint, p_limit int) returns jsonb
language sql stable set search_path = public, pg_temp as $$
  select magpie_pull((select auth.uid()), p_since, p_limit)
$$;

create function magpie_export_mine() returns jsonb
language sql stable set search_path = public, pg_temp as $$
  select magpie_export((select auth.uid()))
$$;

-- Signed-out callers can run nothing.
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
