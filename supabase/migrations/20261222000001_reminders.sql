-- Reminders. Plain Postgres only; Supabase-only parts are in 20261222000002_reminders_supabase.sql.
--
-- There is no separate queue. What is due is worked out from the tasks
-- themselves, and `reminders_sent` remembers what each device already got.
-- A failed or missed run leaves nothing behind in that table, so the next
-- minute's run finds the same reminder again, for up to two hours.

alter table tasks  add column at_time text check (at_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
alter table series add column at_time text check (at_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');

create index tasks_day on tasks (user_id, scheduled_on) where scheduled_on is not null and deleted_at is null;

-- One row per browser that said yes. `endpoint` is the private address its push
-- service (Google, Mozilla, Apple) gave it; the two keys lock messages so only
-- that browser can read them.
create table push_devices (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null,
  endpoint   text not null unique check (endpoint ~ '^https://' and length(endpoint) <= 1000),
  p256dh     text not null check (length(p256dh) <= 200),
  auth       text not null check (length(auth) <= 100),
  timezone   text not null,
  created_at timestamptz not null default now()
);
create index push_devices_user on push_devices (user_id);

create table reminders_sent (
  device_id  uuid not null references push_devices (id) on delete cascade,
  key        text not null,
  claimed_at timestamptz not null default now(),
  sent_at    timestamptz,
  primary key (device_id, key)
);

-- Save this browser's address. True when it is new for this user. An unknown time
-- zone fails here, so it can never break the timer for everyone else.
create function magpie_save_device(p_user uuid, p_endpoint text, p_p256dh text, p_auth text, p_timezone text) returns boolean
language plpgsql set search_path = public, pg_temp as $$
declare
  known boolean;
begin
  perform now() at time zone p_timezone;
  -- The same browser, now signed in as someone else: the old owner's reminders stop.
  delete from push_devices where endpoint = p_endpoint and user_id <> p_user;
  known := exists (select 1 from push_devices where endpoint = p_endpoint);
  insert into push_devices (user_id, endpoint, p256dh, auth, timezone)
    values (p_user, p_endpoint, p_p256dh, p_auth, p_timezone)
    on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, timezone = excluded.timezone;
  -- Ten browsers is plenty; the oldest make room.
  delete from push_devices where id in (
    select id from push_devices where user_id = p_user order by created_at desc, id offset 10);
  return not known;
end
$$;

create function magpie_remove_device(p_user uuid, p_endpoint text) returns void
language sql set search_path = public, pg_temp as $$
  delete from push_devices where user_id = p_user and endpoint = p_endpoint
$$;

-- Could anything be due for this device right now? Cheap, and may say yes too
-- often: src/domain/reminders/due.ts makes the real decision.
create function magpie_device_may_have_due(d push_devices) returns boolean
language sql stable set search_path = public, pg_temp as $$
  with t as (select now() at time zone d.timezone as local),
  w as (select local, local - interval '2 hours' as since from t),
  wants as (select exists (select 1 from settings where user_id = d.user_id and key = 'remindTasks' and value = 'true') as tasks)
  select (wants.tasks and (
      exists (
        select 1 from tasks x
        where x.user_id = d.user_id and x.deleted_at is null and x.done_at is null and x.at_time is not null
          and x.scheduled_on between w.since::date and w.local::date
          and x.scheduled_on + x.at_time::time > w.since and x.scheduled_on + x.at_time::time <= w.local
          and not exists (
            select 1 from reminders_sent s
            where s.device_id = d.id and s.sent_at is not null
              and s.key = 'task:' || x.id || ':' || to_char(x.scheduled_on, 'YYYY-MM-DD') || 'T' || x.at_time))
      or exists (
        select 1 from series x, lateral (values (w.since::date), (w.local::date)) as v (day)
        where x.user_id = d.user_id and x.deleted_at is null and x.at_time is not null
          and v.day >= x.starts_on and (x.ends_on is null or v.day <= x.ends_on)
          and v.day + x.at_time::time > w.since and v.day + x.at_time::time <= w.local)))
    or exists (
      select 1 from settings x
      where x.user_id = d.user_id and x.key in ('remindMorning', 'remindNight')
        and case
          when x.value ->> 'on' = 'true' and x.value ->> 'at' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
          then w.local::date + (x.value ->> 'at')::time > w.since and w.local::date + (x.value ->> 'at')::time <= w.local
          else false
        end
        and not exists (
          select 1 from reminders_sent s
          where s.device_id = d.id and s.sent_at is not null and s.key = x.key || ':' || to_char(w.local, 'YYYY-MM-DD')))
  from w, wants
$$;

-- For each device with something that may be due: all it takes to decide, as one JSON document.
create function magpie_reminders_due() returns jsonb
language sql stable set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'device', jsonb_build_object('id', d.id, 'endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth),
    'timezone', d.timezone,
    'since', d.created_at,
    'tasks', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'kind', x.kind, 'text', x.text, 'scheduled_on', x.scheduled_on, 'at_time', x.at_time,
        'done_at', x.done_at, 'series_id', x.series_id, 'occurrence_on', x.occurrence_on, 'clocks', x.clocks))
      from tasks x
      where x.user_id = d.user_id and x.deleted_at is null and x.scheduled_on between l.today - 7 and l.today + 1), '[]'),
    'series', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'rule', x.rule, 'starts_on', x.starts_on, 'ends_on', x.ends_on, 'text', x.text,
        'at_time', x.at_time, 'clocks', x.clocks))
      from series x
      where x.user_id = d.user_id and x.deleted_at is null and x.starts_on <= l.today + 1 and (x.ends_on is null or x.ends_on >= l.today - 1)), '[]'),
    'taken', coalesce((
      select jsonb_agg(jsonb_build_object('series_id', x.series_id, 'occurrence_on', x.occurrence_on))
      from tasks x
      where x.user_id = d.user_id and x.series_id is not null and x.occurrence_on between l.today - 1 and l.today + 1), '[]'),
    'settings', coalesce((
      select jsonb_agg(jsonb_build_object('key', x.key, 'value', x.value, 'clocks', x.clocks))
      from settings x
      where x.user_id = d.user_id and x.deleted_at is null and x.key in ('remindTasks', 'remindMorning', 'remindNight')), '[]'),
    'sent', coalesce((select jsonb_agg(s.key) from reminders_sent s where s.device_id = d.id and s.sent_at is not null), '[]')
  )), '[]')
  from push_devices d, lateral (select (now() at time zone d.timezone)::date as today) l
  where magpie_device_may_have_due(d)
$$;

-- Take these keys before sending. Returns the ones this run got: a run that
-- overlaps gets none of them. A claim left by a crash is free again after two minutes.
create function magpie_claim_reminders(p_device uuid, p_keys text[]) returns text[]
language sql set search_path = public, pg_temp as $$
  with mine as (
    insert into reminders_sent (device_id, key) select p_device, k from unnest(p_keys) k
    on conflict (device_id, key) do update set claimed_at = now()
      where reminders_sent.sent_at is null and reminders_sent.claimed_at < now() - interval '2 minutes'
    returning key)
  select coalesce(array_agg(key), '{}') from mine
$$;

-- Sent: remember it. Not sent: forget the claim, so the next minute tries again.
create function magpie_finish_reminders(p_device uuid, p_keys text[], p_sent boolean) returns void
language plpgsql set search_path = public, pg_temp as $$
begin
  if p_sent then
    update reminders_sent set sent_at = now() where device_id = p_device and key = any(p_keys);
  else
    delete from reminders_sent where device_id = p_device and key = any(p_keys) and sent_at is null;
  end if;
end
$$;

-- The push service says this address is gone.
create function magpie_forget_device(p_device uuid) returns void
language sql set search_path = public, pg_temp as $$
  delete from push_devices where id = p_device
$$;

create function magpie_tidy_reminders() returns void
language sql set search_path = public, pg_temp as $$
  delete from reminders_sent where claimed_at < now() - interval '3 days'
$$;
