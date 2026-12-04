-- Expose only profile fields that are intended to be public to signed-in members.
-- Private notes and the full profile settings JSON stay inaccessible.
create or replace function public.get_public_profile(p_user_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  result jsonb;
begin
  if (select auth.uid()) is null then raise exception 'Sign in to view profiles'; end if;
  if p_user_id is null then raise exception 'Choose a profile to view'; end if;

  select jsonb_build_object(
    'id', p.id,
    'display_name', p.display_name,
    'handle', p.handle,
    'bio', p.bio,
    'avatar_url', coalesce(p.avatar_url, nullif(p.settings ->> 'avatarImage', '')),
    'show_rating_averages', coalesce((p.settings ->> 'showRatingAverages')::boolean, true),
    'show_lifetime_stats', coalesce((p.settings ->> 'showLifetimeStats')::boolean, true),
    'review_count', case when coalesce((p.settings ->> 'showLifetimeStats')::boolean, true)
      then (select count(*) from public.public_reviews r where r.author_id = p.id) else null end,
    'circle_count', case when coalesce((p.settings ->> 'showLifetimeStats')::boolean, true)
      then (select count(*) from public.rating_circles c where c.owner_id = p.id) else null end,
    'averages', case when coalesce((p.settings ->> 'showRatingAverages')::boolean, true) then
      coalesce((select jsonb_agg(jsonb_build_object('media_type', stats.media_type, 'average', stats.average, 'count', stats.count))
        from (select r.media_type, round(avg(r.rating)::numeric, 1) as average, count(*) as count
          from public.public_reviews r where r.author_id = p.id group by r.media_type order by r.media_type) stats), '[]'::jsonb)
      else '[]'::jsonb end,
    'collections', coalesce((select case when jsonb_typeof(w.data -> 'collections') = 'array' then w.data -> 'collections' else '[]'::jsonb end
      from public.user_workspaces w where w.user_id = p.id), '[]'::jsonb),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object(
        'id', recent.id, 'title', recent.title, 'media_type', recent.media_type,
        'rating', recent.rating, 'review', recent.review, 'cover_image', recent.cover_image))
      from (select r.id, r.title, r.media_type, r.rating, r.review, r.cover_image
        from public.public_reviews r where r.author_id = p.id order by r.created_at desc limit 20) recent), '[]'::jsonb),
    'posts', coalesce((select jsonb_agg(jsonb_build_object(
        'id', recent.id, 'body', recent.body, 'image_url', recent.image_url, 'created_at', recent.created_at))
      from (select s.id, s.body, s.image_url, s.created_at
        from public.social_posts s where s.user_id = p.id order by s.created_at desc limit 20) recent), '[]'::jsonb)
  ) into result
  from public.profiles p
  where p.id = p_user_id;
  return result;
end;
$$;
revoke all on function public.get_public_profile(uuid) from public, anon;
grant execute on function public.get_public_profile(uuid) to authenticated;
