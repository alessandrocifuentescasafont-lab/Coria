-- Social features live in normalized, RLS-protected tables. Private notes remain
-- in the owner's workspace and are never copied into the public review feed.

update public.profiles
set avatar_url = coalesce(avatar_url, nullif(settings ->> 'avatarImage', ''))
where settings ? 'avatarImage';

drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Signed-in users can view their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create table if not exists public.social_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 280),
  created_at timestamptz not null default now()
);

create table if not exists public.public_reviews (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null,
  title text not null check (char_length(btrim(title)) > 0),
  media_type text not null,
  status text not null default 'Completed',
  rating smallint not null check (rating between 1 and 7),
  review text not null default '',
  cover_image text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (author_id, client_id)
);

create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> addressee_id),
  unique (requester_id, addressee_id)
);
create unique index if not exists friend_requests_one_edge_idx
  on public.friend_requests (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

create table if not exists public.rating_circles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null,
  work_title text not null check (char_length(btrim(work_title)) > 0),
  media_type text not null default 'Other',
  is_private boolean not null default false,
  cover_image text,
  cover_fit text not null default 'contain' check (cover_fit in ('cover', 'contain')),
  cover_x smallint not null default 50 check (cover_x between 0 and 100),
  cover_y smallint not null default 50 check (cover_y between 0 and 100),
  created_at timestamptz not null default now(),
  unique (owner_id, client_id)
);

create table if not exists public.rating_circle_memberships (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.rating_circles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'active' check (status in ('pending', 'active', 'declined')),
  role text not null default 'member' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  unique (circle_id, user_id)
);

create table if not exists public.rating_circle_reviews (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.rating_circles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 7),
  review text not null check (char_length(btrim(review)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (circle_id, user_id)
);

create index if not exists social_posts_created_idx on public.social_posts (created_at desc);
create index if not exists public_reviews_created_idx on public.public_reviews (created_at desc);
create index if not exists friend_requests_addressee_idx on public.friend_requests (addressee_id, status, created_at desc);
create index if not exists rating_circles_public_created_idx on public.rating_circles (created_at desc) where not is_private;
create index if not exists rating_circle_memberships_user_idx on public.rating_circle_memberships (user_id, status, circle_id);
create index if not exists rating_circle_reviews_circle_idx on public.rating_circle_reviews (circle_id, created_at desc);

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_circle_owner(p_circle_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.rating_circles c
    where c.id = p_circle_id and c.owner_id = (select auth.uid())
  );
$$;

create or replace function private.is_circle_member(p_circle_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.rating_circle_memberships m
    where m.circle_id = p_circle_id and m.user_id = (select auth.uid()) and m.status = 'active'
  );
$$;

create or replace function private.can_view_circle(p_circle_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.rating_circles c
    where c.id = p_circle_id and (
      not c.is_private or c.owner_id = (select auth.uid()) or exists (
        select 1 from public.rating_circle_memberships m
        where m.circle_id = c.id and m.user_id = (select auth.uid()) and m.status = 'active'
      )
    )
  );
$$;
revoke all on function private.is_circle_owner(uuid) from public, anon;
revoke all on function private.is_circle_member(uuid) from public, anon;
revoke all on function private.can_view_circle(uuid) from public, anon;
grant execute on function private.is_circle_owner(uuid) to authenticated;
grant execute on function private.is_circle_member(uuid) to authenticated;
grant execute on function private.can_view_circle(uuid) to authenticated;

alter table public.social_posts enable row level security;
alter table public.public_reviews enable row level security;
alter table public.friend_requests enable row level security;
alter table public.rating_circles enable row level security;
alter table public.rating_circle_memberships enable row level security;
alter table public.rating_circle_reviews enable row level security;

revoke all on table public.social_posts, public.public_reviews, public.friend_requests,
  public.rating_circles, public.rating_circle_memberships, public.rating_circle_reviews from anon;
grant select, insert, update, delete on table public.social_posts, public.public_reviews,
  public.friend_requests, public.rating_circles, public.rating_circle_memberships,
  public.rating_circle_reviews to authenticated;

create policy "Signed-in users can read public posts" on public.social_posts
  for select to authenticated using (true);
create policy "Users can create their own posts" on public.social_posts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can edit their own posts" on public.social_posts
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete their own posts" on public.social_posts
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Signed-in users can read public reviews" on public.public_reviews
  for select to authenticated using (true);
create policy "Users can publish their own reviews" on public.public_reviews
  for insert to authenticated with check ((select auth.uid()) = author_id);
create policy "Users can edit their own reviews" on public.public_reviews
  for update to authenticated using ((select auth.uid()) = author_id) with check ((select auth.uid()) = author_id);
create policy "Users can delete their own reviews" on public.public_reviews
  for delete to authenticated using ((select auth.uid()) = author_id);

create policy "Participants can read their friend requests" on public.friend_requests
  for select to authenticated using ((select auth.uid()) in (requester_id, addressee_id));
create policy "Users can send friend requests" on public.friend_requests
  for insert to authenticated with check ((select auth.uid()) = requester_id and status = 'pending');
create policy "Recipients can respond to friend requests" on public.friend_requests
  for update to authenticated using ((select auth.uid()) = addressee_id)
  with check ((select auth.uid()) = addressee_id and status in ('accepted', 'declined'));
create policy "Participants can remove friend requests" on public.friend_requests
  for delete to authenticated using ((select auth.uid()) in (requester_id, addressee_id));

create policy "Users can view circles they can access" on public.rating_circles
  for select to authenticated using (private.can_view_circle(id));
create policy "Users can create circles as their owner" on public.rating_circles
  for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "Owners can edit their circles" on public.rating_circles
  for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "Owners can delete their circles" on public.rating_circles
  for delete to authenticated using ((select auth.uid()) = owner_id);

create policy "Members and owners can view circle memberships" on public.rating_circle_memberships
  for select to authenticated using (
    user_id = (select auth.uid()) or private.is_circle_owner(circle_id)
    or (status = 'active' and private.can_view_circle(circle_id))
  );
create policy "Users can join public circles or request private access" on public.rating_circle_memberships
  for insert to authenticated with check (
    (user_id = (select auth.uid()) and (
      status = 'pending' or (status = 'active' and private.can_view_circle(circle_id))
    )) or (private.is_circle_owner(circle_id) and status = 'active')
  );
create policy "Circle owners can approve requests" on public.rating_circle_memberships
  for update to authenticated using (private.is_circle_owner(circle_id))
  with check (private.is_circle_owner(circle_id) and status = 'active');
create policy "Users can cancel their own membership" on public.rating_circle_memberships
  for delete to authenticated using (user_id = (select auth.uid()) or private.is_circle_owner(circle_id));

create policy "Circle participants can read reviews" on public.rating_circle_reviews
  for select to authenticated using (private.can_view_circle(circle_id));
create policy "Active members can post their own circle review" on public.rating_circle_reviews
  for insert to authenticated with check (
    user_id = (select auth.uid()) and private.is_circle_member(circle_id)
  );
create policy "Members can edit their own circle review" on public.rating_circle_reviews
  for update to authenticated using (
    user_id = (select auth.uid()) and private.is_circle_member(circle_id)
  ) with check (user_id = (select auth.uid()) and private.is_circle_member(circle_id));
create policy "Members can remove their own circle review" on public.rating_circle_reviews
  for delete to authenticated using (user_id = (select auth.uid()));

create or replace function public.ensure_circle_owner_membership()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.rating_circle_memberships (circle_id, user_id, status, role)
  values (new.id, new.owner_id, 'active', 'owner')
  on conflict (circle_id, user_id) do nothing;
  return new;
end;
$$;
revoke all on function public.ensure_circle_owner_membership() from public, anon, authenticated;
drop trigger if exists rating_circle_owner_membership on public.rating_circles;
create trigger rating_circle_owner_membership after insert on public.rating_circles
  for each row execute function public.ensure_circle_owner_membership();

create or replace function public.search_people(p_query text)
returns table (id uuid, handle text, display_name text, bio text, avatar_url text, relationship text)
language plpgsql stable security definer set search_path = '' as $$
declare
  q text := lower(btrim(regexp_replace(coalesce(p_query, ''), '^@', '')));
begin
  if (select auth.uid()) is null then raise exception 'Sign in to search for people'; end if;
  if char_length(q) < 2 then return; end if;
  return query
  select p.id, p.handle, p.display_name, p.bio,
    coalesce(p.avatar_url, nullif(p.settings ->> 'avatarImage', '')),
    case
      when exists (select 1 from public.friend_requests f where f.status = 'accepted'
        and least(f.requester_id, f.addressee_id) = least((select auth.uid()), p.id)
        and greatest(f.requester_id, f.addressee_id) = greatest((select auth.uid()), p.id)) then 'friends'
      when exists (select 1 from public.friend_requests f where f.requester_id = (select auth.uid())
        and f.addressee_id = p.id and f.status = 'pending') then 'sent'
      when exists (select 1 from public.friend_requests f where f.addressee_id = (select auth.uid())
        and f.requester_id = p.id and f.status = 'pending') then 'received'
      else 'none'
    end
  from public.profiles p
  where p.id <> (select auth.uid()) and (
    lower(coalesce(p.display_name, '')) like '%' || q || '%'
    or lower(regexp_replace(coalesce(p.handle, ''), '^@', '')) like '%' || q || '%'
  )
  order by case when lower(regexp_replace(coalesce(p.handle, ''), '^@', '')) = q then 0 else 1 end,
    p.display_name
  limit 20;
end;
$$;
revoke all on function public.search_people(text) from public, anon;
grant execute on function public.search_people(text) to authenticated;

create or replace function public.get_my_friendships()
returns table (id uuid, peer_id uuid, peer_name text, peer_handle text, peer_avatar text, status text, incoming boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'Sign in to view friends'; end if;
  return query
  select f.id, p.id, p.display_name, p.handle,
    coalesce(p.avatar_url, nullif(p.settings ->> 'avatarImage', '')),
    f.status, f.addressee_id = (select auth.uid())
  from public.friend_requests f
  join public.profiles p on p.id = case when f.requester_id = (select auth.uid()) then f.addressee_id else f.requester_id end
  where (select auth.uid()) in (f.requester_id, f.addressee_id)
  order by f.updated_at desc;
end;
$$;
revoke all on function public.get_my_friendships() from public, anon;
grant execute on function public.get_my_friendships() to authenticated;

create or replace function public.get_social_feed(p_limit integer default 50)
returns table (
  kind text, id uuid, user_id uuid, author_name text, author_handle text, author_avatar text,
  content text, media_title text, media_type text, rating smallint, cover_image text, created_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'Sign in to view the community'; end if;
  return query
  select stream.kind, stream.id, stream.user_id, stream.author_name, stream.author_handle,
    stream.author_avatar, stream.content, stream.media_title, stream.media_type, stream.rating,
    stream.cover_image, stream.created_at
  from (
    select 'post'::text as kind, s.id, s.user_id, p.display_name as author_name, p.handle as author_handle,
      coalesce(p.avatar_url, nullif(p.settings ->> 'avatarImage', '')) as author_avatar,
      s.body as content, null::text as media_title, null::text as media_type, null::smallint as rating,
      null::text as cover_image, s.created_at
    from public.social_posts s join public.profiles p on p.id = s.user_id
    union all
    select 'review'::text, r.id, r.author_id, p.display_name, p.handle,
      coalesce(p.avatar_url, nullif(p.settings ->> 'avatarImage', '')),
      r.review, r.title, r.media_type, r.rating, r.cover_image, r.created_at
    from public.public_reviews r join public.profiles p on p.id = r.author_id
  ) as stream
  order by stream.created_at desc
  limit greatest(1, least(coalesce(p_limit, 50), 100));
end;
$$;
revoke all on function public.get_social_feed(integer) from public, anon;
grant execute on function public.get_social_feed(integer) to authenticated;

create or replace function public.list_rating_circles(p_limit integer default 100)
returns table (
  id uuid, client_id text, media_title text, media_type text, owner_id uuid, creator text, creator_handle text,
  is_private boolean, cover_image text, cover_fit text, cover_x smallint, cover_y smallint,
  members jsonb, pending_requests jsonb, reviews jsonb, membership_status text
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'Sign in to view rating circles'; end if;
  return query
  select c.id, c.client_id, c.work_title, c.media_type, c.owner_id, p.display_name, p.handle,
    c.is_private, c.cover_image, c.cover_fit, c.cover_x, c.cover_y,
    coalesce((select jsonb_agg(jsonb_build_object('user_id', m.user_id, 'name', mp.display_name, 'handle', mp.handle, 'role', m.role) order by m.created_at)
      from public.rating_circle_memberships m join public.profiles mp on mp.id = m.user_id
      where m.circle_id = c.id and m.status = 'active'), '[]'::jsonb),
    case when c.owner_id = (select auth.uid()) then
      coalesce((select jsonb_agg(jsonb_build_object('user_id', m.user_id, 'name', mp.display_name, 'handle', mp.handle, 'membership_id', m.id) order by m.created_at)
        from public.rating_circle_memberships m join public.profiles mp on mp.id = m.user_id
        where m.circle_id = c.id and m.status = 'pending'), '[]'::jsonb)
      else '[]'::jsonb end,
    coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'user_id', r.user_id, 'author', rp.display_name, 'rating', r.rating, 'review', r.review, 'created_at', r.created_at) order by r.created_at)
      from public.rating_circle_reviews r join public.profiles rp on rp.id = r.user_id
      where r.circle_id = c.id), '[]'::jsonb),
    (select m.status from public.rating_circle_memberships m where m.circle_id = c.id and m.user_id = (select auth.uid()))
  from public.rating_circles c join public.profiles p on p.id = c.owner_id
  where private.can_view_circle(c.id)
  order by c.created_at desc
  limit greatest(1, least(coalesce(p_limit, 100), 200));
end;
$$;
revoke all on function public.list_rating_circles(integer) from public, anon;
grant execute on function public.list_rating_circles(integer) to authenticated;

-- Migrate the prototype's per-user JSON to the shared tables without exposing
-- private reflections. User workspaces remain intact as the private source of truth.
insert into public.social_posts (user_id, body, created_at)
select w.user_id, left(btrim(item ->> 'text'), 280),
  coalesce(nullif(item ->> 'createdAt', '')::timestamptz, now())
from public.user_workspaces w
cross join lateral jsonb_array_elements(case when jsonb_typeof(w.data -> 'posts') = 'array' then w.data -> 'posts' else '[]'::jsonb end) item
where char_length(btrim(coalesce(item ->> 'text', ''))) between 1 and 280;

insert into public.public_reviews (author_id, client_id, title, media_type, status, rating, review, cover_image)
select w.user_id, item ->> 'id', item ->> 'title', coalesce(item ->> 'type', 'Other'),
  coalesce(item ->> 'status', 'Completed'), (item ->> 'coralRating')::smallint,
  coalesce(item ->> 'review', ''), nullif(item ->> 'coverImage', '')
from public.user_workspaces w
cross join lateral jsonb_array_elements(case when jsonb_typeof(w.data -> 'media') = 'array' then w.data -> 'media' else '[]'::jsonb end) item
where nullif(item ->> 'id', '') is not null and char_length(btrim(coalesce(item ->> 'title', ''))) > 0
  and coalesce(item ->> 'coralRating', '') ~ '^[1-7]$'
on conflict (author_id, client_id) do nothing;

insert into public.rating_circles (owner_id, client_id, work_title, media_type, is_private, cover_image, cover_fit, cover_x, cover_y)
select w.user_id, item ->> 'id', coalesce(item ->> 'mediaTitle', 'Untitled work'),
  coalesce(m.media_type, 'Other'), coalesce((item ->> 'isPrivate')::boolean, false),
  nullif(item ->> 'coverImage', ''), coalesce(item ->> 'coverFit', 'contain'),
  coalesce(nullif(item ->> 'coverX', '')::smallint, 50), coalesce(nullif(item ->> 'coverY', '')::smallint, 50)
from public.user_workspaces w
cross join lateral jsonb_array_elements(case when jsonb_typeof(w.data -> 'groups') = 'array' then w.data -> 'groups' else '[]'::jsonb end) item
left join lateral (
  select x ->> 'type' as media_type from jsonb_array_elements(case when jsonb_typeof(w.data -> 'media') = 'array' then w.data -> 'media' else '[]'::jsonb end) x
  where x ->> 'groupId' = item ->> 'id' limit 1
) m on true
where nullif(item ->> 'id', '') is not null and char_length(btrim(coalesce(item ->> 'mediaTitle', ''))) > 0
on conflict (owner_id, client_id) do nothing;

insert into public.rating_circle_memberships (circle_id, user_id, status, role)
select c.id, c.owner_id, 'active', 'owner' from public.rating_circles c
on conflict (circle_id, user_id) do nothing;

insert into public.rating_circle_memberships (circle_id, user_id, status, role)
select c.id, p.id, 'active', 'member'
from public.rating_circles c
join public.user_workspaces w on w.user_id = c.owner_id
cross join lateral jsonb_array_elements(case when jsonb_typeof(w.data -> 'groups') = 'array' then w.data -> 'groups' else '[]'::jsonb end) g
cross join lateral jsonb_array_elements(case when jsonb_typeof(g -> 'members') = 'array' then g -> 'members' else '[]'::jsonb end) member_name
join public.profiles p on lower(btrim(p.display_name)) = lower(btrim(member_name #>> '{}'))
where c.owner_id = w.user_id and c.client_id = g ->> 'id' and p.id <> c.owner_id
on conflict (circle_id, user_id) do nothing;

insert into public.rating_circle_reviews (circle_id, user_id, rating, review, created_at)
select c.id, p.id, (rev ->> 'rating')::smallint, rev ->> 'review',
  coalesce(nullif(rev ->> 'createdAt', '')::timestamptz, now())
from public.rating_circles c
join public.user_workspaces w on w.user_id = c.owner_id
cross join lateral jsonb_array_elements(case when jsonb_typeof(w.data -> 'groups') = 'array' then w.data -> 'groups' else '[]'::jsonb end) g
cross join lateral jsonb_array_elements(case when jsonb_typeof(g -> 'reviews') = 'array' then g -> 'reviews' else '[]'::jsonb end) rev
join public.profiles p on lower(btrim(p.display_name)) = lower(btrim(rev ->> 'author'))
where c.owner_id = w.user_id and c.client_id = g ->> 'id'
  and coalesce(rev ->> 'rating', '') ~ '^[1-7]$'
  and char_length(btrim(coalesce(rev ->> 'review', ''))) > 0
on conflict (circle_id, user_id) do nothing;
