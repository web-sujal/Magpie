-- Steps and links a repeat gives to each of its days, as [{ id, text }] and
-- [{ id, url, label }]. Null means none. Sync picks new columns up by itself.
alter table series add column steps jsonb;
alter table series add column links jsonb;
