-- Optional batch identifier on each independently tracked culture or plate.
-- Existing records remain unchanged; IDs are protected against concurrent duplicate inserts.
alter table public.cultures add column if not exists culture_batch_id text;
create unique index if not exists cultures_culture_id_lower_uidx on public.cultures (lower(culture_id));
