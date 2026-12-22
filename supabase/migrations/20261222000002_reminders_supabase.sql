-- Supabase-only parts of reminders: who may call what, and the every-minute timer.

create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
declare t text;
begin
  foreach t in array array['push_devices', 'reminders_sent'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end
$$;
alter table push_devices add foreign key (user_id) references auth.users (id) on delete cascade;

-- Two secrets live in Supabase Vault, never in this file:
--   reminder_secret  proves that a call comes from our own server, and that the timer's call comes from here
--   reminder_url     where the timer calls, e.g. https://<app>/api/reminders/run
create function magpie_vault(p_name text) returns text
language sql stable security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = p_name
$$;

-- No policies on the two tables: they are reached only through these functions,
-- which run as their owner and check who is asking.

-- For a signed-in user, about their own browser.
create function magpie_save_my_device(p_endpoint text, p_p256dh text, p_auth text, p_timezone text) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if (select auth.uid()) is null then raise exception 'signed out' using errcode = '42501'; end if;
  return magpie_save_device((select auth.uid()), p_endpoint, p_p256dh, p_auth, p_timezone);
end
$$;

create function magpie_remove_my_device(p_endpoint text) returns void
language sql security definer set search_path = public, pg_temp as $$
  select magpie_remove_device((select auth.uid()), p_endpoint)
$$;

-- For our server, which has no signed-in user when the timer calls it.
create function magpie_check_secret(p_secret text) returns void
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if p_secret is distinct from magpie_vault('reminder_secret') or p_secret is null then
    raise exception 'wrong secret' using errcode = '42501';
  end if;
end
$$;

create function magpie_server_due(p_secret text) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform magpie_check_secret(p_secret);
  return magpie_reminders_due();
end
$$;

create function magpie_server_claim(p_secret text, p_device uuid, p_keys text[]) returns text[]
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform magpie_check_secret(p_secret);
  return magpie_claim_reminders(p_device, p_keys);
end
$$;

create function magpie_server_finish(p_secret text, p_device uuid, p_keys text[], p_sent boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform magpie_check_secret(p_secret);
  perform magpie_finish_reminders(p_device, p_keys, p_sent);
end
$$;

create function magpie_server_forget(p_secret text, p_device uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform magpie_check_secret(p_secret);
  perform magpie_forget_device(p_device);
end
$$;

-- The timer. Usually nothing is due and it stops here, without calling the app.
create function magpie_reminders_tick() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  url    text := magpie_vault('reminder_url');
  secret text := magpie_vault('reminder_secret');
begin
  if url is null or secret is null then return; end if;
  if exists (select 1 from push_devices d where magpie_device_may_have_due(d)) then
    perform net.http_post(
      url := url,
      headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || secret),
      body := '{}'::jsonb,
      timeout_milliseconds := 30000);
  end if;
end
$$;

-- New functions are open to everyone by default. Close them all, then open the few that are meant to be called.
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname in (
      'magpie_save_device', 'magpie_remove_device', 'magpie_device_may_have_due', 'magpie_reminders_due', 'magpie_claim_reminders',
      'magpie_finish_reminders', 'magpie_forget_device', 'magpie_tidy_reminders', 'magpie_vault', 'magpie_save_my_device',
      'magpie_remove_my_device', 'magpie_check_secret', 'magpie_server_due', 'magpie_server_claim', 'magpie_server_finish',
      'magpie_server_forget', 'magpie_reminders_tick')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
end
$$;
grant execute on function magpie_save_my_device(text, text, text, text), magpie_remove_my_device(text) to authenticated;
grant execute on function magpie_server_due(text), magpie_server_claim(text, uuid, text[]),
  magpie_server_finish(text, uuid, text[], boolean), magpie_server_forget(text, uuid) to anon;

select cron.schedule('magpie-reminders', '* * * * *', 'select public.magpie_reminders_tick()');
select cron.schedule('magpie-reminders-tidy', '17 3 * * *',
  $$select public.magpie_tidy_reminders(); delete from cron.job_run_details where end_time < now() - interval '3 days'$$);
