-- 認定ナビの「研修・発表の記録」（2026-11-30）。作業療法士・言語聴覚士は、アカウントの種類が「一般」で、投稿ができない決まり
-- （allow_insert_posts）のため、記録も保存できなかった。投稿の決まりは緩めず、自分だけに見える記録を足す入口だけを作る。
create or replace function public.add_my_achievement(p_category text, p_title text, p_date date, p_points numeric default null)
returns uuid language plpgsql security definer set search_path to ''
as $function$
declare
  uid uuid := (select auth.uid());
  new_id uuid;
begin
  if uid is null then raise exception 'ログインしてください'; end if;
  if not exists (select 1 from public.users u where u.id = uid and (u.account_type <> 'general' or public.is_rehab_pro(uid))) then
    raise exception 'このアカウントでは記録できません';
  end if;
  if p_category is null or p_category not in ('conference','case_presentation','training','paper','other') then raise exception '種類が正しくありません'; end if;
  if char_length(btrim(coalesce(p_title, ''))) not between 1 and 200 then raise exception '名前は200文字までで入れてください'; end if;
  if p_date is null or p_date < date '1950-01-01' or p_date > current_date + 366 then raise exception '日付が正しくありません'; end if;
  if p_points is not null and (p_points < 0 or p_points > 1000) then raise exception 'ポイントは0〜1000で入れてください'; end if;
  if (select count(*) from public.posts p where p.user_id = uid and p.created_at > now() - interval '1 day'
        and p.post_type in ('conference','case_presentation','training','paper','other')) >= 100 then
    raise exception '記録は、1日100件までです';
  end if;
  insert into public.posts (user_id, title, content, post_type, achieved_on, visibility, is_public, title_public, is_anonymous, target_level, group_id, details)
  values (uid, btrim(p_title), '', p_category, p_date, 'private', false, false, false, 'all', null,
          case when p_points is null then '{}'::jsonb else jsonb_build_object('cpd_points', p_points::text) end)
  returning id into new_id;
  return new_id;
end $function$;
revoke all on function public.add_my_achievement(text, text, date, numeric) from public, anon;
grant execute on function public.add_my_achievement(text, text, date, numeric) to authenticated;

-- 「一般」のアカウントの記録は、あとから公開にしたり、別の種類の投稿に変えたりできない（足す制限だけ。ほかの利用者には影響しない）
drop policy if exists general_posts_stay_private on public.posts;
create policy general_posts_stay_private on public.posts as restrictive for update to authenticated
using (true)
with check (
  not (select public.is_general_user())
  or (visibility = 'private' and not is_public and not title_public and group_id is null
      and post_type in ('conference','case_presentation','training','paper','other'))
);
