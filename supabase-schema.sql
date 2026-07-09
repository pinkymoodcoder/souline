create table if not exists public.brand_purpose_work (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  statements jsonb not null default '[]'::jsonb,
  chosen_statement text,
  chosen_text text,
  chosen_answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.brand_purpose_work enable row level security;

drop policy if exists "Users can read their own Brand Purpose work" on public.brand_purpose_work;
create policy "Users can read their own Brand Purpose work"
on public.brand_purpose_work
for select
using (auth.uid() = user_id);

drop policy if exists "Users can create their own Brand Purpose work" on public.brand_purpose_work;
create policy "Users can create their own Brand Purpose work"
on public.brand_purpose_work
for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update their own Brand Purpose work" on public.brand_purpose_work;
create policy "Users can update their own Brand Purpose work"
on public.brand_purpose_work
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create table if not exists public.brand_vision_mission_work (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  statements jsonb not null default '[]'::jsonb,
  chosen_statement text,
  chosen_text text,
  chosen_answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.brand_vision_mission_work enable row level security;

drop policy if exists "Users can read their own Vision Mission work" on public.brand_vision_mission_work;
create policy "Users can read their own Vision Mission work"
on public.brand_vision_mission_work
for select
using (auth.uid() = user_id);

drop policy if exists "Users can create their own Vision Mission work" on public.brand_vision_mission_work;
create policy "Users can create their own Vision Mission work"
on public.brand_vision_mission_work
for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update their own Vision Mission work" on public.brand_vision_mission_work;
create policy "Users can update their own Vision Mission work"
on public.brand_vision_mission_work
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create table if not exists public.brand_target_audience_work (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  statements jsonb not null default '[]'::jsonb,
  chosen_statement text,
  chosen_text text,
  chosen_answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.brand_target_audience_work enable row level security;

drop policy if exists "Users can read their own Target Audience work" on public.brand_target_audience_work;
create policy "Users can read their own Target Audience work"
on public.brand_target_audience_work
for select
using (auth.uid() = user_id);

drop policy if exists "Users can create their own Target Audience work" on public.brand_target_audience_work;
create policy "Users can create their own Target Audience work"
on public.brand_target_audience_work
for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update their own Target Audience work" on public.brand_target_audience_work;
create policy "Users can update their own Target Audience work"
on public.brand_target_audience_work
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
