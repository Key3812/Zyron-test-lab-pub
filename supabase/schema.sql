-- Innova Physics AI Lab — Supabase PostgreSQL Schema
-- Run this SQL inside Supabase SQL Editor (https://supabase.com/dashboard)

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text not null default 'O''quvchi',
  group_name text not null default 'Fizika',
  avatar_url text,
  total_score integer not null default 0,
  solved_count integer not null default 0,
  correct_count integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

grant usage on schema public to anon, authenticated, service_role;
grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;

drop policy if exists "Public profiles are readable by everyone" on public.profiles;
-- Everyone logged in (or anonymous viewer) can read leaderboard rankings
create policy "Public profiles are readable by everyone"
  on public.profiles for select
  using (true);

drop policy if exists "Users can insert own profile" on public.profiles;
-- Users can insert their own profile
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
-- Users can update their own profile
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Automatically create a profile row on new user registration (Google OAuth or Email)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, group_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1), 'O''quvchi'),
    coalesce(new.raw_user_meta_data ->> 'group_name', 'Fizika'),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Enable Realtime on profiles for live leaderboard updates
alter publication supabase_realtime add table public.profiles;
