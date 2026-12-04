-- Add photo attachments and private one-to-one messaging for accepted friends.

alter table public.social_posts add column if not exists image_url text;
alter table public.social_posts alter column body set default '';
alter table public.social_posts drop constraint if exists social_posts_body_check;
alter table public.social_posts add constraint social_posts_body_or_image_check
  check ((char_length(btrim(body)) between 1 and 280) or (image_url is not null and char_length(btrim(body)) = 0));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('social-post-images', 'social-post-images', true, 5242880,
  array['image/jpeg','image/png','image/webp','image/gif','image/avif'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users upload their own public post photos" on storage.objects;
create policy "Users upload their own public post photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'social-post-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users replace their own public post photos" on storage.objects;
create policy "Users replace their own public post photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'social-post-images' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'social-post-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users delete their own public post photos" on storage.objects;
create policy "Users delete their own public post photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'social-post-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_low uuid not null references auth.users(id) on delete cascade,
  user_high uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (user_low < user_high),
  unique (user_low, user_high)
);
create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists conversation_members_user_idx on public.conversation_members (user_id, conversation_id);
create index if not exists messages_conversation_created_idx on public.messages (conversation_id, created_at);

create or replace function private.is_conversation_member(p_conversation_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.conversation_members m
    where m.conversation_id = p_conversation_id and m.user_id = (select auth.uid())
  );
$$;
revoke all on function private.is_conversation_member(uuid) from public, anon;
grant execute on function private.is_conversation_member(uuid) to authenticated;

alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
revoke all on table public.conversations, public.conversation_members, public.messages from anon, authenticated;
grant select on table public.conversations, public.conversation_members, public.messages to authenticated;
grant insert on table public.messages to authenticated;

create policy "Conversation participants can read their conversations" on public.conversations
  for select to authenticated using (private.is_conversation_member(id));
create policy "Conversation participants can see members" on public.conversation_members
  for select to authenticated using (user_id = (select auth.uid()) or private.is_conversation_member(conversation_id));
create policy "Conversation participants can read messages" on public.messages
  for select to authenticated using (private.is_conversation_member(conversation_id));
create policy "Friends can send messages as themselves" on public.messages
  for insert to authenticated with check (
    author_id = (select auth.uid()) and private.is_conversation_member(conversation_id)
  );

create or replace function public.create_friend_conversation(p_friend_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  current_user_id uuid := (select auth.uid());
  low_user_id uuid;
  high_user_id uuid;
  result_id uuid;
begin
  if current_user_id is null then raise exception 'Sign in to message friends'; end if;
  if p_friend_id is null or p_friend_id = current_user_id then raise exception 'Choose a friend to message'; end if;
  if not exists (
    select 1 from public.friend_requests f
    where f.status = 'accepted'
      and least(f.requester_id, f.addressee_id) = least(current_user_id, p_friend_id)
      and greatest(f.requester_id, f.addressee_id) = greatest(current_user_id, p_friend_id)
  ) then raise exception 'You can only message accepted friends'; end if;

  low_user_id := least(current_user_id, p_friend_id);
  high_user_id := greatest(current_user_id, p_friend_id);
  insert into public.conversations (user_low, user_high)
  values (low_user_id, high_user_id)
  on conflict (user_low, user_high) do update set user_low = excluded.user_low
  returning id into result_id;
  insert into public.conversation_members (conversation_id, user_id)
  values (result_id, low_user_id), (result_id, high_user_id)
  on conflict (conversation_id, user_id) do nothing;
  return result_id;
end;
$$;
revoke all on function public.create_friend_conversation(uuid) from public, anon;
grant execute on function public.create_friend_conversation(uuid) to authenticated;

create or replace function public.get_my_conversations()
returns table (
  conversation_id uuid, peer_id uuid, peer_name text, peer_handle text, peer_avatar text,
  last_message text, last_message_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'Sign in to view conversations'; end if;
  return query
  select c.id, other.user_id, p.display_name, p.handle,
    coalesce(p.avatar_url, nullif(p.settings ->> 'avatarImage', '')),
    latest.body, latest.created_at
  from public.conversations c
  join public.conversation_members mine on mine.conversation_id = c.id and mine.user_id = (select auth.uid())
  join public.conversation_members other on other.conversation_id = c.id and other.user_id <> (select auth.uid())
  join public.profiles p on p.id = other.user_id
  left join lateral (
    select m.body, m.created_at from public.messages m
    where m.conversation_id = c.id order by m.created_at desc limit 1
  ) latest on true
  order by latest.created_at desc nulls last, c.created_at desc;
end;
$$;
revoke all on function public.get_my_conversations() from public, anon;
grant execute on function public.get_my_conversations() to authenticated;

drop function public.get_social_feed(integer);
create function public.get_social_feed(p_limit integer default 50)
returns table (
  kind text, id uuid, user_id uuid, author_name text, author_handle text, author_avatar text,
  content text, image_url text, media_title text, media_type text, rating smallint, cover_image text, created_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'Sign in to view the community'; end if;
  return query
  select stream.kind, stream.id, stream.user_id, stream.author_name, stream.author_handle,
    stream.author_avatar, stream.content, stream.image_url, stream.media_title, stream.media_type,
    stream.rating, stream.cover_image, stream.created_at
  from (
    select 'post'::text as kind, s.id, s.user_id, p.display_name as author_name, p.handle as author_handle,
      coalesce(p.avatar_url, nullif(p.settings ->> 'avatarImage', '')) as author_avatar,
      s.body as content, s.image_url, null::text as media_title, null::text as media_type,
      null::smallint as rating, null::text as cover_image, s.created_at
    from public.social_posts s join public.profiles p on p.id = s.user_id
    union all
    select 'review'::text, r.id, r.author_id, p.display_name, p.handle,
      coalesce(p.avatar_url, nullif(p.settings ->> 'avatarImage', '')),
      r.review, null::text, r.title, r.media_type, r.rating, r.cover_image, r.created_at
    from public.public_reviews r join public.profiles p on p.id = r.author_id
  ) as stream
  order by stream.created_at desc
  limit greatest(1, least(coalesce(p_limit, 50), 100));
end;
$$;
revoke all on function public.get_social_feed(integer) from public, anon;
grant execute on function public.get_social_feed(integer) to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages') then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;
