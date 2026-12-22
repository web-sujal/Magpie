-- Sync merge rules, checked in the real database. Run: pnpm test:db
begin;
select plan(20);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test');

create temp table u as select '00000000-0000-0000-0000-00000000000a'::uuid as a,
                              '00000000-0000-0000-0000-00000000000b'::uuid as b;

-- Clocks: time_counter_device. L = laptop, P = phone.
create function pg_temp.c(t text, dev text) returns text language sql as $$
  select '2026-12-11T' || t || ':00.000Z_0000_' || dev $$;

create function pg_temp.push(p jsonb) returns jsonb language sql as $$
  select magpie_apply((select a from u), p) $$;

create function pg_temp.task(f text) returns text language sql as $$
  select to_jsonb(t) ->> f from tasks t
  where user_id = (select a from u) and id = '10000000-0000-0000-0000-000000000001' $$;

-- 1. Create
select is(
  pg_temp.push(jsonb_build_array(jsonb_build_object(
    'table', 'tasks', 'id', '10000000-0000-0000-0000-000000000001',
    'fields', '{"text":"Buy milk","scheduled_on":"2026-12-11","position":"a0"}'::jsonb,
    'clocks', jsonb_build_object('text', pg_temp.c('10:00','L'), 'scheduled_on', pg_temp.c('10:00','L'), 'position', pg_temp.c('10:00','L'))
  ))) -> 'rev', '1'::jsonb, 'a new row gets rev 1');
select is(pg_temp.task('text'), 'Buy milk', 'row is stored');

-- 2. Resend is harmless
select is(
  pg_temp.push(jsonb_build_array(jsonb_build_object(
    'table', 'tasks', 'id', '10000000-0000-0000-0000-000000000001',
    'fields', '{"text":"Buy milk"}'::jsonb, 'clocks', jsonb_build_object('text', pg_temp.c('10:00','L'))
  ))) -> 'rev', '1'::jsonb, 'resending the same change does not bump rev');

-- 3. Per field, the newest made edit wins, whatever order they sync in
select pg_temp.push(jsonb_build_array(jsonb_build_object(
  'table', 'tasks', 'id', '10000000-0000-0000-0000-000000000001',
  'fields', '{"text":"Buy milk x2","done_at":"2026-12-11T11:10:00Z"}'::jsonb,
  'clocks', jsonb_build_object('text', pg_temp.c('11:12','P'), 'done_at', pg_temp.c('11:10','P')))));
select is(pg_temp.task('rev'), '2', 'phone push bumps rev once for one row');

select is(
  pg_temp.push(jsonb_build_array(jsonb_build_object(
    'table', 'tasks', 'id', '10000000-0000-0000-0000-000000000001',
    'fields', '{"text":"Buy oat milk 2L"}'::jsonb, 'clocks', jsonb_build_object('text', pg_temp.c('11:05','L'))
  ))) -> 'accepted', '["10000000-0000-0000-0000-000000000001"]'::jsonb, 'an older edit is still accepted (outbox clears)');
select is(pg_temp.task('text'), 'Buy milk x2', 'but the older edit loses');
select isnt(pg_temp.task('done_at'), null, 'the tick on another field is kept');

select pg_temp.push(jsonb_build_array(jsonb_build_object(
  'table', 'tasks', 'id', '10000000-0000-0000-0000-000000000001',
  'fields', '{"position":"a0V"}'::jsonb, 'clocks', jsonb_build_object('position', pg_temp.c('13:00','L')))));
select is(pg_temp.task('text'), 'Buy milk x2', 'a move leaves the text alone');
select is(pg_temp.task('position'), 'a0V', 'the move lands');

-- 4. Delete beats a newer edit; undo brings it back
select pg_temp.push(jsonb_build_array(jsonb_build_object(
  'table', 'tasks', 'id', '10000000-0000-0000-0000-000000000001',
  'fields', '{"deleted_at":"2026-12-11T14:00:00Z"}'::jsonb, 'clocks', jsonb_build_object('deleted_at', pg_temp.c('14:00','L')))));
select pg_temp.push(jsonb_build_array(jsonb_build_object(
  'table', 'tasks', 'id', '10000000-0000-0000-0000-000000000001',
  'fields', '{"text":"edited later"}'::jsonb, 'clocks', jsonb_build_object('text', pg_temp.c('14:30','P')))));
select isnt(pg_temp.task('deleted_at'), null, 'a newer edit does not undelete');

select pg_temp.push(jsonb_build_array(jsonb_build_object(
  'table', 'tasks', 'id', '10000000-0000-0000-0000-000000000001',
  'fields', '{"deleted_at":null}'::jsonb, 'clocks', jsonb_build_object('deleted_at', pg_temp.c('15:00','L')))));
select is(pg_temp.task('deleted_at'), null, 'undo (deleted_at = null, newer clock) restores it');

-- 5. Future clocks are capped at server time
select pg_temp.push(jsonb_build_array(jsonb_build_object(
  'table', 'tasks', 'id', '10000000-0000-0000-0000-000000000001',
  'fields', '{"notes":"from the future"}'::jsonb,
  'clocks', jsonb_build_object('notes', '2099-01-01T00:00:00.000Z_0000_P'))));
select ok(left((pg_temp.task('clocks')::jsonb ->> 'notes'), 4) <> '2099', 'a clock from the future is capped');

-- 6. A bad change is rejected alone; the rest go through
select is(
  jsonb_array_length(pg_temp.push(jsonb_build_array(
    jsonb_build_object('table', 'tasks', 'id', '10000000-0000-0000-0000-000000000002',
      'fields', '{"text":"no day and no list"}'::jsonb, 'clocks', jsonb_build_object('text', pg_temp.c('16:00','L'))),
    jsonb_build_object('table', 'nope', 'id', '10000000-0000-0000-0000-000000000003', 'fields', '{}'::jsonb, 'clocks', '{}'::jsonb),
    jsonb_build_object('table', 'steps', 'id', '20000000-0000-0000-0000-000000000001',
      'fields', '{"task_id":"10000000-0000-0000-0000-000000000001","text":"oat"}'::jsonb,
      'clocks', jsonb_build_object('task_id', pg_temp.c('16:00','L'), 'text', pg_temp.c('16:00','L')))
  )) -> 'rejected'), 2, 'invalid rows and unknown tables are rejected');
select ok((select count(*) = 1 from steps), 'the valid change in the same push is saved');

-- 7. A task added to a list deleted elsewhere goes to "Found after sync"
select pg_temp.push(jsonb_build_array(
  jsonb_build_object('table', 'tabs', 'id', '30000000-0000-0000-0000-000000000001',
    'fields', '{"name":"Home"}'::jsonb, 'clocks', jsonb_build_object('name', pg_temp.c('09:00','L'))),
  jsonb_build_object('table', 'lists', 'id', '40000000-0000-0000-0000-000000000001',
    'fields', '{"tab_id":"30000000-0000-0000-0000-000000000001","name":"Groceries","deleted_at":"2026-12-11T17:00:00Z"}'::jsonb,
    'clocks', jsonb_build_object('tab_id', pg_temp.c('09:00','L'), 'name', pg_temp.c('09:00','L'), 'deleted_at', pg_temp.c('17:00','L')))));
select pg_temp.push(jsonb_build_array(jsonb_build_object(
  'table', 'tasks', 'id', '10000000-0000-0000-0000-000000000005',
  'fields', '{"text":"Eggs","list_id":"40000000-0000-0000-0000-000000000001"}'::jsonb,
  'clocks', jsonb_build_object('text', pg_temp.c('17:05','P'), 'list_id', pg_temp.c('17:05','P')))));
select is(
  (select l.name from tasks t join lists l on l.user_id = t.user_id and l.id = t.list_id
   where t.id = '10000000-0000-0000-0000-000000000005'),
  'Found after sync', 'the orphan moved to Found after sync');

-- 8. Pull pages by rev and never skips
select is((magpie_pull((select a from u), 0, 2) ->> 'more')::boolean, true, 'first page says there is more');
select is(jsonb_array_length(magpie_pull((select a from u), 0, 2) -> 'rows'), 2, 'page size is respected');
select is(
  (select count(*)::int from jsonb_array_elements(magpie_pull((select a from u), 0, 1000) -> 'rows')),
  (select (select count(*) from tasks where user_id = (select a from u)) + (select count(*) from steps where user_id = (select a from u)) + (select count(*) from tabs where user_id = (select a from u)) + (select count(*) from lists where user_id = (select a from u)))::int,
  'a full pull returns every row once');

-- 9. Row-level security: B cannot see or change A's rows
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select is((select count(*)::int from tasks), 0, 'B sees none of A''s tasks');
select throws_ok(
  $$select magpie_apply('00000000-0000-0000-0000-00000000000a', '[]'::jsonb)$$,
  '42501', null, 'B cannot write as A');

select * from finish();
rollback;
