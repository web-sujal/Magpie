-- Local database only (`supabase db reset`). Never run on the real project.
-- The secret the timer and the app share. `reminder_url` is left out, so the local timer stays quiet.
select vault.create_secret('local-reminder-secret', 'reminder_secret')
where not exists (select 1 from vault.secrets where name = 'reminder_secret');
