-- Magpie schema. Plain Postgres only: nothing here depends on Supabase.
-- Supabase-only parts (auth.users, auth.uid(), grants) live in 20261212000002_supabase.sql.

-- One change counter per user. Locking this row serialises a user's pushes,
-- so revs always commit in order and a pull can never skip a row.
create table sync_counters (
  user_id uuid primary key,
  rev     bigint not null default 0
);

create table tabs (
  id         uuid not null,
  user_id    uuid not null,
  name       text not null default '',
  position   text not null default 'a0',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  clocks     jsonb not null default '{}',
  rev        bigint not null default 0,
  primary key (user_id, id)
);

create table lists (
  id         uuid not null,
  user_id    uuid not null,
  tab_id     uuid not null,
  name       text not null default '',
  position   text not null default 'a0',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  clocks     jsonb not null default '{}',
  rev        bigint not null default 0,
  primary key (user_id, id)
);

create table series (
  id         uuid not null,
  user_id    uuid not null,
  rule       jsonb not null,
  starts_on  date not null,
  ends_on    date,
  text       text not null default '',
  highlight  text check (highlight in ('red', 'amber', 'blue', 'teal')),
  notes      text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  clocks     jsonb not null default '{}',
  rev        bigint not null default 0,
  primary key (user_id, id)
);

create table tasks (
  id            uuid not null,
  user_id       uuid not null,
  kind          text not null default 'task' check (kind in ('task', 'heading')),
  text          text not null default '',
  scheduled_on  date,
  list_id       uuid,
  position      text not null default 'a0',
  done_at       timestamptz,
  highlight     text check (highlight in ('red', 'amber', 'blue', 'teal')),
  notes         text not null default '',
  folded        boolean not null default false,
  series_id     uuid,
  occurrence_on date,
  rolled_from   date,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz,
  clocks        jsonb not null default '{}',
  rev           bigint not null default 0,
  primary key (user_id, id),
  check ((scheduled_on is null) <> (list_id is null))
);

create table steps (
  id         uuid not null,
  user_id    uuid not null,
  task_id    uuid not null,
  text       text not null default '',
  done       boolean not null default false,
  position   text not null default 'a0',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  clocks     jsonb not null default '{}',
  rev        bigint not null default 0,
  primary key (user_id, id)
);

create table links (
  id         uuid not null,
  user_id    uuid not null,
  task_id    uuid not null,
  url        text not null check (url ~* '^https?://'),
  label      text not null default '',
  position   text not null default 'a0',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  clocks     jsonb not null default '{}',
  rev        bigint not null default 0,
  primary key (user_id, id)
);

-- One row per setting key (theme, dock, days shown, ...), so two devices
-- changing different settings never overwrite each other.
create table settings (
  id         uuid not null,
  user_id    uuid not null,
  key        text not null,
  value      jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  clocks     jsonb not null default '{}',
  rev        bigint not null default 0,
  primary key (user_id, id),
  unique (user_id, key)
);

create index tabs_rev     on tabs     (user_id, rev);
create index lists_rev    on lists    (user_id, rev);
create index series_rev   on series   (user_id, rev);
create index tasks_rev    on tasks    (user_id, rev);
create index steps_rev    on steps    (user_id, rev);
create index links_rev    on links    (user_id, rev);
create index settings_rev on settings (user_id, rev);
create index tasks_list   on tasks    (user_id, list_id) where list_id is not null;

-- ---------------------------------------------------------------- helpers

create function magpie_synced_tables() returns text[]
language sql immutable as $$
  select array['tabs', 'lists', 'series', 'tasks', 'steps', 'links', 'settings']
$$;

-- Columns a client may change. Sync bookkeeping is the server's job.
create function magpie_columns(p_table text) returns text[]
language sql stable set search_path = public, pg_temp as $$
  select array_agg(attname::text order by attnum)
  from pg_attribute
  where attrelid = format('public.%I', p_table)::regclass
    and attnum > 0 and not attisdropped
    and attname not in ('id', 'user_id', 'created_at', 'updated_at', 'clocks', 'rev')
$$;

-- Clock format: '2026-12-11T11:12:00.000Z_0000_d7f3a9' (time, counter, device).
-- A clock from the future would win every conflict, so cap it at server time.
create function magpie_clamp_clock(p_clock text) returns text
language sql stable as $$
  select case
    when p_clock is null then null
    when left(p_clock, 24)::timestamptz > now() + interval '5 minutes'
      then to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || substr(p_clock, 25)
    else p_clock
  end
$$;

create function magpie_server_clock() returns text
language sql stable as $$
  select to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '_0000_server'
$$;

-- Merge one row: per field, the newer clock wins. Returns true if the row changed.
-- A delete is just `deleted_at` being set; edits never touch it, so a delete
-- beats edits, and only an undo (deleted_at = null, newer clock) revives a row.
create function magpie_merge_row(
  p_user uuid, p_table text, p_id uuid, p_fields jsonb, p_clocks jsonb
) returns boolean
language plpgsql set search_path = public, pg_temp as $$
declare
  cols     text[] := magpie_columns(p_table);
  cur      jsonb;
  merged   jsonb;
  clocks   jsonb;
  f        text;
  incoming text;
  changed  boolean := false;
  next_rev bigint;
  keys     text[];
begin
  if not p_table = any(magpie_synced_tables()) then
    raise exception 'unknown table %', p_table;
  end if;

  execute format('select to_jsonb(x) from public.%I x where user_id = $1 and id = $2 for update', p_table)
    into cur using p_user, p_id;

  merged := coalesce(cur, jsonb_build_object('id', p_id, 'user_id', p_user));
  clocks := coalesce(cur -> 'clocks', '{}'::jsonb);

  for f in select jsonb_object_keys(p_fields) loop
    continue when not f = any(cols);
    incoming := magpie_clamp_clock(p_clocks ->> f);
    if incoming is null then
      raise exception 'missing clock for %.%', p_table, f;
    end if;
    if clocks ->> f is null or incoming > clocks ->> f then
      merged := jsonb_set(merged, array[f], p_fields -> f);
      clocks := jsonb_set(clocks, array[f], to_jsonb(incoming));
      changed := true;
    end if;
  end loop;

  if not changed then
    return false;
  end if;

  update sync_counters set rev = rev + 1 where user_id = p_user returning rev into next_rev;
  merged := merged || jsonb_build_object('clocks', clocks, 'rev', next_rev, 'updated_at', now());

  if cur is null then
    -- Insert only the keys we have, so column defaults fill the rest.
    select array_agg(k) into keys from jsonb_object_keys(merged) k
      where k = any(cols || array['id', 'user_id', 'updated_at', 'clocks', 'rev']);
    execute format(
      'insert into public.%1$I (%2$s) select %2$s from jsonb_populate_record(null::public.%1$I, $1)',
      p_table, (select string_agg(quote_ident(k), ', ') from unnest(keys) k)
    ) using merged;
  else
    execute format(
      'update public.%1$I t set (%2$s) = (select %2$s from jsonb_populate_record(null::public.%1$I, $1))
       where t.user_id = $2 and t.id = $3',
      p_table,
      (select string_agg(quote_ident(c), ', ') from unnest(cols || array['updated_at', 'clocks', 'rev']) c)
    ) using merged, p_user, p_id;
  end if;

  return true;
end
$$;

-- Live tasks inside a deleted list (added offline while another device
-- deleted the list) move to a "Found after sync" list instead of vanishing.
create function magpie_rescue_orphans(p_user uuid) returns void
language plpgsql set search_path = public, pg_temp as $$
declare
  found_list uuid := md5(p_user::text || ':found-list')::uuid;
  found_tab  uuid;
  clock      text := magpie_server_clock();
  orphan     uuid;
begin
  for orphan in
    select t.id from tasks t
    join lists l on l.user_id = t.user_id and l.id = t.list_id
    where t.user_id = p_user and t.deleted_at is null
      and l.deleted_at is not null
  loop
    if not exists (select 1 from lists where user_id = p_user and id = found_list and deleted_at is null) then
      select id into found_tab from tabs
        where user_id = p_user and deleted_at is null
        order by position, id limit 1;
      if found_tab is null then
        found_tab := md5(p_user::text || ':found-tab')::uuid;
        perform magpie_merge_row(p_user, 'tabs', found_tab,
          jsonb_build_object('name', 'Found', 'position', 'a0', 'deleted_at', null),
          jsonb_build_object('name', clock, 'position', clock, 'deleted_at', clock));
      end if;
      perform magpie_merge_row(p_user, 'lists', found_list,
        jsonb_build_object('tab_id', found_tab, 'name', 'Found after sync', 'position', 'Zz', 'deleted_at', null),
        jsonb_build_object('tab_id', clock, 'name', clock, 'position', clock, 'deleted_at', clock));
    end if;
    perform magpie_merge_row(p_user, 'tasks', orphan,
      jsonb_build_object('list_id', found_list), jsonb_build_object('list_id', clock));
  end loop;
end
$$;

-- ---------------------------------------------------------------- API

-- changes: [{ table, id, fields: {col: value}, clocks: {col: clock} }]
-- Returns { accepted: [id], rejected: [{id, table, error}], rev }.
-- Resending the same change is harmless: equal clocks change nothing.
-- A bad change is rejected on its own so it can never block the outbox.
create function magpie_apply(p_user uuid, p_changes jsonb) returns jsonb
language plpgsql set search_path = public, pg_temp as $$
declare
  ch       jsonb;
  accepted jsonb := '[]';
  rejected jsonb := '[]';
  current  bigint;
begin
  insert into sync_counters (user_id) values (p_user) on conflict do nothing;
  perform 1 from sync_counters where user_id = p_user for update;

  for ch in select * from jsonb_array_elements(p_changes) loop
    begin
      perform magpie_merge_row(p_user, ch ->> 'table', (ch ->> 'id')::uuid,
        coalesce(ch -> 'fields', '{}'), coalesce(ch -> 'clocks', '{}'));
      accepted := accepted || to_jsonb(ch ->> 'id');
    exception when others then
      rejected := rejected || jsonb_build_object('id', ch ->> 'id', 'table', ch ->> 'table', 'error', sqlerrm);
    end;
  end loop;

  perform magpie_rescue_orphans(p_user);

  select rev into current from sync_counters where user_id = p_user;
  return jsonb_build_object('accepted', accepted, 'rejected', rejected, 'rev', current);
end
$$;

-- Rows changed after `since`, oldest first, one page at a time.
-- Returns { rows: [{table, row}], rev, more }.
create function magpie_pull(p_user uuid, p_since bigint, p_limit int) returns jsonb
language sql stable set search_path = public, pg_temp as $$
  with changed as (
    (select 'tabs' as t, rev, to_jsonb(x) as r from tabs x where user_id = p_user and rev > p_since order by rev limit p_limit + 1)
    union all
    (select 'lists', rev, to_jsonb(x) from lists x where user_id = p_user and rev > p_since order by rev limit p_limit + 1)
    union all
    (select 'series', rev, to_jsonb(x) from series x where user_id = p_user and rev > p_since order by rev limit p_limit + 1)
    union all
    (select 'tasks', rev, to_jsonb(x) from tasks x where user_id = p_user and rev > p_since order by rev limit p_limit + 1)
    union all
    (select 'steps', rev, to_jsonb(x) from steps x where user_id = p_user and rev > p_since order by rev limit p_limit + 1)
    union all
    (select 'links', rev, to_jsonb(x) from links x where user_id = p_user and rev > p_since order by rev limit p_limit + 1)
    union all
    (select 'settings', rev, to_jsonb(x) from settings x where user_id = p_user and rev > p_since order by rev limit p_limit + 1)
  ),
  page as (select * from changed order by rev limit p_limit)
  select jsonb_build_object(
    'rows', coalesce((select jsonb_agg(jsonb_build_object('table', t, 'row', r) order by rev) from page), '[]'),
    'rev',  coalesce((select max(rev) from page), p_since),
    'more', (select count(*) from changed) > p_limit
  )
$$;

-- Everything the user has, deleted rows included, as one JSON document.
create function magpie_export(p_user uuid) returns jsonb
language sql stable set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'version',     1,
    'exported_at', now(),
    'tabs',     coalesce((select jsonb_agg(to_jsonb(x) order by rev) from tabs x     where user_id = p_user), '[]'),
    'lists',    coalesce((select jsonb_agg(to_jsonb(x) order by rev) from lists x    where user_id = p_user), '[]'),
    'series',   coalesce((select jsonb_agg(to_jsonb(x) order by rev) from series x   where user_id = p_user), '[]'),
    'tasks',    coalesce((select jsonb_agg(to_jsonb(x) order by rev) from tasks x    where user_id = p_user), '[]'),
    'steps',    coalesce((select jsonb_agg(to_jsonb(x) order by rev) from steps x    where user_id = p_user), '[]'),
    'links',    coalesce((select jsonb_agg(to_jsonb(x) order by rev) from links x    where user_id = p_user), '[]'),
    'settings', coalesce((select jsonb_agg(to_jsonb(x) order by rev) from settings x where user_id = p_user), '[]')
  )
$$;
