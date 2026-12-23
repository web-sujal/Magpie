-- The days a task was on and did not get done, oldest first, as ["2026-12-04", ...].
-- Null means none. Sync picks new columns up by itself.
alter table tasks add column missed_on jsonb;
-- How many missed days it had when you last decided what to do with it in Check-in.
alter table tasks add column settled_at_miss integer;
