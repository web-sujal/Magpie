-- Reminders in the real database: what is found, claimed once, retried, and who may ask. Run: pnpm test:db
begin;
select plan(24);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test');
-- The machine's own secrets, if any, step aside until the rollback.
delete from vault.secrets where name in ('reminder_secret', 'reminder_url');
delete from push_devices;

create function pg_temp.a() returns uuid language sql as $$ select '00000000-0000-0000-0000-00000000000a'::uuid $$;
create function pg_temp.b() returns uuid language sql as $$ select '00000000-0000-0000-0000-00000000000b'::uuid $$;
create function pg_temp.dev() returns uuid language sql as $$ select id from push_devices where endpoint = 'https://push.test/phone' $$;
create function pg_temp.may() returns boolean language sql as $$ select magpie_device_may_have_due(d) from push_devices d where endpoint = 'https://push.test/phone' $$;
create function pg_temp.local(ago interval) returns timestamp language sql as $$ select now() at time zone 'Asia/Calcutta' - ago $$;
create function pg_temp.plan_task(ago interval) returns void language sql as $$
  update tasks set scheduled_on = pg_temp.local(ago)::date, at_time = to_char(pg_temp.local(ago), 'HH24:MI') $$;

-- Devices
select is(magpie_save_device(pg_temp.a(), 'https://push.test/phone', 'k', 'a', 'Asia/Calcutta'), true, 'a new browser is new');
select is(magpie_save_device(pg_temp.a(), 'https://push.test/phone', 'k2', 'a', 'Asia/Calcutta'), false, 'saving it again only updates it');
select throws_ok($$select magpie_save_device(pg_temp.a(), 'https://push.test/x', 'k', 'a', 'Mars/Base')$$, '22023', null, 'an unknown time zone is refused');

-- What may be due
insert into settings (id, user_id, key, value) values
  (gen_random_uuid(), pg_temp.a(), 'remindTasks', 'true'),
  (gen_random_uuid(), pg_temp.a(), 'remindMorning', '{"on": false, "at": "08:30"}');
insert into tasks (id, user_id, text, scheduled_on) values ('10000000-0000-0000-0000-000000000001', pg_temp.a(), 'Call the bank', '2020-01-01');
select is(pg_temp.may(), false, 'a task without a time is never due');
select pg_temp.plan_task('0 minutes');
select is(pg_temp.may(), true, 'a task is due at its time on the device''s own clock');
select pg_temp.plan_task('-2 minutes');
select is(pg_temp.may(), false, 'but not before');
select pg_temp.plan_task('90 minutes');
select is(pg_temp.may(), true, 'a missed run finds it again later');
select pg_temp.plan_task('125 minutes');
select is(pg_temp.may(), false, 'for two hours, no longer');
select pg_temp.plan_task('1 minute');
update settings set value = 'false' where key = 'remindTasks';
select is(pg_temp.may(), false, 'nothing when task reminders are off');
update settings set value = 'true' where key = 'remindTasks';

-- The hand-over
select is(jsonb_array_length(magpie_reminders_due()), 1, 'the device with something due is handed over');
select is(magpie_reminders_due() -> 0 -> 'tasks' -> 0 ->> 'text', 'Call the bank', 'with its tasks');

-- Claim, retry, sent
create temp table k as select array['task:10000000-0000-0000-0000-000000000001:' || to_char(pg_temp.local('1 minute'), 'YYYY-MM-DD"T"HH24:MI')] as keys;
select is(magpie_claim_reminders(pg_temp.dev(), (select keys from k)), (select keys from k), 'the first run gets the reminder');
select is(magpie_claim_reminders(pg_temp.dev(), (select keys from k)), '{}'::text[], 'an overlapping run does not');
select magpie_finish_reminders(pg_temp.dev(), (select keys from k), false);
select is(magpie_claim_reminders(pg_temp.dev(), (select keys from k)), (select keys from k), 'after a failed send, the next run gets it again');
update reminders_sent set claimed_at = now() - interval '3 minutes';
select is(magpie_claim_reminders(pg_temp.dev(), (select keys from k)), (select keys from k), 'so does a claim left by a crash');
select magpie_finish_reminders(pg_temp.dev(), (select keys from k), true);
update reminders_sent set claimed_at = now() - interval '3 minutes';
select is(magpie_claim_reminders(pg_temp.dev(), (select keys from k)), '{}'::text[], 'once sent, nobody gets it again');
select is(pg_temp.may(), false, 'and the timer has nothing left to do');

-- The timer calls the app only when something may be due
select pg_temp.plan_task('5 minutes');
select magpie_reminders_tick();
select is((select count(*)::int from net.http_request_queue), 0, 'without its secrets the timer stays quiet');
select vault.create_secret('s3cret', 'reminder_secret'), vault.create_secret('https://app.test/api/reminders/run', 'reminder_url');
select magpie_reminders_tick();
select is((select url from net.http_request_queue), 'https://app.test/api/reminders/run', 'with them it calls the app');

-- Who may ask
set local role anon;
select throws_ok($$select magpie_server_due('wrong')$$, '42501', null, 'a wrong secret gets nothing');
select lives_ok($$select magpie_server_due('s3cret')$$, 'our server gets in with the right one');
select throws_ok($$select magpie_vault('reminder_secret')$$, '42501', null, 'nobody can read the secret itself');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select throws_ok($$select * from push_devices$$, '42501', null, 'a signed-in user cannot list devices');
select magpie_remove_my_device('https://push.test/phone');
reset role;
select isnt(pg_temp.dev(), null, 'B cannot remove A''s phone');

select * from finish();
rollback;
