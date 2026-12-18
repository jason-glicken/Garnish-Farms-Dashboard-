create table public.tincture_batches (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id),
 batch_code text not null check (length(trim(batch_code))>0),
 strain text not null check (length(trim(strain))>0),
 harvest_id bigint references public.harvests(id) on delete set null,
 harvest_label text,
 dried_grams numeric not null check (dried_grams>0),
 alcohol_ml numeric not null check (alcohol_ml>0),
 alcohol_abv numeric not null check (alcohol_abv>0 and alcohol_abv<=100),
 started_on date not null,
 soak_days integer not null default 42 check (soak_days between 1 and 365),
 stage text not null default 'Alcohol extraction' check (stage in ('Alcohol extraction','Water extraction','Blending','Bottling','Completed')),
 stage_started_on date not null,
 next_due date,
 stage_history jsonb not null default '[]'::jsonb check (jsonb_typeof(stage_history)='array'),
 alcohol_recovered_ml numeric check (alcohol_recovered_ml>=0),
 water_input_ml numeric check (water_input_ml>=0),
 water_recovered_ml numeric check (water_recovered_ml>=0),
 blended_ml numeric check (blended_ml>=0),
 bottle_ml numeric check (bottle_ml>0),
 bottles_produced integer check (bottles_produced>=0),
 bottles_remaining integer check (bottles_remaining>=0 and bottles_remaining<=bottles_produced),
 completed_on date,
 notes text not null default '',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(user_id,batch_code),
 check(stage_started_on>=started_on),
 check(next_due is null or next_due>=stage_started_on),
 check((stage='Completed')=(completed_on is not null)),
 check(completed_on is null or (completed_on>=started_on and bottles_produced is not null and bottles_remaining is not null and bottle_ml is not null))
);
alter table public.tincture_batches enable row level security;
revoke all on public.tincture_batches from anon, authenticated;
grant select,insert,update on public.tincture_batches to authenticated;
create policy tincture_read on public.tincture_batches for select to authenticated using ((select auth.uid())=user_id);
create policy tincture_insert on public.tincture_batches for insert to authenticated with check ((select auth.uid())=user_id);
create policy tincture_update on public.tincture_batches for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create index tincture_harvest_idx on public.tincture_batches(harvest_id);