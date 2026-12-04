create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  handle text unique,
  display_name text not null default '',
  bio text not null default '',
  avatar_url text,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_media (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  media_type text not null,
  status text not null default 'completed',
  rating smallint check (rating between 1 and 7),
  review text not null default '',
  private_notes text not null default '',
  cover_url text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- The prototype keeps nested circle, collection, friend, post, and UI state together.
-- This per-user row preserves that complete workspace; profiles and media remain queryable tables.
create table if not exists public.user_workspaces (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.user_media enable row level security;
alter table public.user_workspaces enable row level security;

create policy "Profiles are viewable by everyone" on public.profiles for select using (true);
create policy "Users can insert their own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update their own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "Users can view their own media" on public.user_media for select using (auth.uid() = user_id);
create policy "Users can add their own media" on public.user_media for insert with check (auth.uid() = user_id);
create policy "Users can update their own media" on public.user_media for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own media" on public.user_media for delete using (auth.uid() = user_id);
create policy "Users can view their own workspace" on public.user_workspaces for select using (auth.uid() = user_id);
create policy "Users can create their own workspace" on public.user_workspaces for insert with check (auth.uid() = user_id);
create policy "Users can update their own workspace" on public.user_workspaces for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, handle)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name', ''), nullif(new.raw_user_meta_data ->> 'handle', ''));
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
