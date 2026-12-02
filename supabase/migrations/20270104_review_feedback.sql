-- 口コミを書いた人への見返り（リハ職の本音）。
--  ① 参考になった: 読んだ人が押す。書いた人には、お知らせで「○人の参考になりました」と届く（押した人は分からない）
--  ② 閲覧数: 口コミごとに、1日あたりの読まれた回数を数える。書いた人のマイページに出す
--  ③ お礼のメール: 口コミを新しく書いたとき、1回だけ。「○月○日から公開されています」
-- 読み書きは、すべて関数経由（表には、直接のポリシーを作らない）。

-- ① 参考になった
create table if not exists public.review_helpful (
  review_id uuid not null references public.hospital_reviews(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (review_id, user_id)
);
create index if not exists review_helpful_user_idx on public.review_helpful (user_id, created_at);
alter table public.review_helpful enable row level security;
revoke all on public.review_helpful from anon, authenticated;

-- ② 閲覧数（日ごとの合計だけ。だれが読んだかは、残さない）
create table if not exists public.review_views (
  review_id uuid not null references public.hospital_reviews(id) on delete cascade,
  day date not null,
  n integer not null default 0,
  primary key (review_id, day)
);
alter table public.review_views enable row level security;
revoke all on public.review_views from anon, authenticated;

-- お知らせに「○人」を載せるための列
alter table public.notifications add column if not exists count integer;

-- ③ メール設定に、お礼のメールを加える
create or replace function public.set_my_email_notification_kind(p_kind text, p_enabled boolean)
returns void language plpgsql security definer set search_path to '' as $function$
begin
  if p_kind not in ('comment', 'message', 'follow', 'answer', 'reminder', 'workplace_question', 'review_thanks') then
    raise exception 'bad kind';
  end if;
  update public.users
     set email_notification_kinds = coalesce(email_notification_kinds, '{}'::jsonb) || jsonb_build_object(p_kind, p_enabled)
   where id = (select auth.uid());
end
$function$;

-- 閲覧数を数える。ブラウザが、1日1回だけ呼ぶ。自分の口コミは数えない。1回に20件まで
create or replace function public.record_review_views(p_ids uuid[])
returns void language plpgsql security definer set search_path to '' as $function$
begin
  if p_ids is null or cardinality(p_ids) = 0 then return; end if;
  insert into public.review_views (review_id, day, n)
  select r.id, (now() at time zone 'Asia/Tokyo')::date, 1
    from public.hospital_reviews r
   where r.id = any (p_ids[1:20]) and r.user_id is distinct from (select auth.uid())
  on conflict (review_id, day) do update set n = public.review_views.n + 1;
end $function$;
revoke all on function public.record_review_views(uuid[]) from public;
grant execute on function public.record_review_views(uuid[]) to anon, authenticated;

-- 口コミごとの「参考になった」の人数と、自分が押したか（ログインなしでも、人数は見える）
create or replace function public.get_review_helpful(p_ids uuid[])
returns table(review_id uuid, helpful bigint, marked boolean)
language sql stable security definer set search_path to '' as $function$
  select r.id,
         (select count(*) from public.review_helpful h where h.review_id = r.id),
         exists (select 1 from public.review_helpful h where h.review_id = r.id and h.user_id = (select auth.uid()))
    from public.hospital_reviews r
   where r.id = any (p_ids[1:50]);
$function$;
revoke all on function public.get_review_helpful(uuid[]) from public;
grant execute on function public.get_review_helpful(uuid[]) to anon, authenticated;

-- 書いた人へのお知らせ。同じ職場の、まだ読んでいないお知らせは、1つにまとめて人数を更新する（actor は入れない＝押した人は分からない）
create or replace function public.notify_review_helpful(p_author uuid, p_hospital uuid)
returns void language plpgsql security definer set search_path to '' as $function$
declare v_total integer; v_id uuid;
begin
  select count(*) into v_total
    from public.review_helpful h join public.hospital_reviews r on r.id = h.review_id
   where r.user_id = p_author and r.hospital_id = p_hospital;
  select n.id into v_id from public.notifications n
   where n.user_id = p_author and n.type = 'review_helpful' and n.hospital_id = p_hospital and n.is_read = false
   order by n.created_at desc limit 1;
  if v_id is not null then
    update public.notifications set count = v_total, created_at = now() where id = v_id;
  else
    insert into public.notifications (user_id, actor_id, type, hospital_id, is_read, count)
    values (p_author, null, 'review_helpful', p_hospital, false, v_total);
  end if;
end $function$;
revoke all on function public.notify_review_helpful(uuid, uuid) from public, anon, authenticated;

-- 参考になったを、付ける・外す。ログインが必要。自分の口コミと、ブロックの相手には付けられない。1日に付けられるのは100件まで
create or replace function public.set_review_helpful(p_review uuid, p_on boolean)
returns bigint language plpgsql security definer set search_path to '' as $function$
declare v_me uuid := (select auth.uid()); v_author uuid; v_hospital uuid; v_rows integer;
begin
  if v_me is null then raise exception 'login required' using errcode = '42501'; end if;
  select r.user_id, r.hospital_id into v_author, v_hospital from public.hospital_reviews r where r.id = p_review;
  if v_author is null then raise exception 'not found' using errcode = 'P0002'; end if;
  if v_author = v_me then raise exception 'own review' using errcode = '42501'; end if;
  if public.is_blocked_between(v_author, v_me) then raise exception 'blocked' using errcode = '42501'; end if;

  if p_on then
    if (select count(*) from public.review_helpful h where h.user_id = v_me and h.created_at > now() - interval '1 day') >= 100 then
      raise exception 'too many' using errcode = '54000';
    end if;
    insert into public.review_helpful (review_id, user_id) values (p_review, v_me) on conflict do nothing;
    get diagnostics v_rows = row_count;
    if v_rows = 1 then
      begin
        perform public.notify_review_helpful(v_author, v_hospital);
      exception when others then
        raise warning 'review helpful notify failed: %', sqlerrm;  -- お知らせの失敗で、押した操作は止めない
      end;
    end if;
  else
    delete from public.review_helpful h where h.review_id = p_review and h.user_id = v_me;
  end if;
  return (select count(*) from public.review_helpful h where h.review_id = p_review);
end $function$;
revoke all on function public.set_review_helpful(uuid, boolean) from public, anon;
grant execute on function public.set_review_helpful(uuid, boolean) to authenticated;

-- 自分の口コミごとの、読まれた回数と、参考になった人数（マイページ用。本人だけ）
create or replace function public.my_review_stats()
returns table(review_id uuid, hospital_id uuid, hospital_name text, created_at timestamptz, views bigint, helpful bigint)
language sql stable security definer set search_path to '' as $function$
  select r.id, r.hospital_id, h.name, r.created_at,
         coalesce((select sum(v.n) from public.review_views v where v.review_id = r.id), 0)::bigint,
         (select count(*) from public.review_helpful x where x.review_id = r.id)
    from public.hospital_reviews r join public.hospitals h on h.id = r.hospital_id
   where r.user_id = (select auth.uid())
   order by r.created_at desc;
$function$;
revoke all on function public.my_review_stats() from public, anon;
grant execute on function public.my_review_stats() to authenticated;

-- ③ お礼のメール。口コミを新しく書いたとき（編集では呼ばれない）、1回だけ。1人1日1通まで。メールを止めている人には送らない
-- メールには、職場の名前を入れない（行き先のURLと、公開日だけ）
create or replace function public.notify_review_thanks(p_user uuid, p_hospital uuid, p_at timestamptz)
returns void language plpgsql security definer set search_path to '' as $function$
declare v_email text; v_enabled boolean; v_kinds jsonb; v_url text; v_secret text; v_date text;
begin
  select u.email, u.email_notifications, u.email_notification_kinds into v_email, v_enabled, v_kinds from public.users u where u.id = p_user;
  if v_email is null or coalesce(v_enabled, false) = false or coalesce(v_kinds ->> 'review_thanks', 'true') = 'false' then return; end if;
  if exists (select 1 from public.email_log l where l.user_id = p_user and l.kind = 'review_thanks' and l.sent_at > now() - interval '1 day') then return; end if;
  select value into v_url from public.app_config where key = 'notify_webhook_url';
  select value into v_secret from public.app_config where key = 'notify_webhook_secret';
  if v_url is null or v_secret is null then return; end if;
  v_date := extract(month from p_at at time zone 'Asia/Tokyo')::int || '月' || extract(day from p_at at time zone 'Asia/Tokyo')::int || '日';
  insert into public.email_log (user_id, kind) values (p_user, 'review_thanks');
  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', v_secret),
    body := jsonb_build_object('to', v_email, 'kind', 'review_thanks', 'hospital_id', p_hospital, 'published_on', v_date),
    timeout_milliseconds := 10000
  );
end $function$;
revoke all on function public.notify_review_thanks(uuid, uuid, timestamptz) from public, anon, authenticated;

create or replace function public.trg_hospital_review_thanks()
returns trigger language plpgsql security definer set search_path to '' as $function$
begin
  begin
    perform public.notify_review_thanks(new.user_id, new.hospital_id, new.created_at);
  exception when others then
    raise warning 'review thanks mail failed: %', sqlerrm;  -- メールの失敗で、口コミの投稿は止めない
  end;
  return new;
end $function$;
revoke all on function public.trg_hospital_review_thanks() from public, anon, authenticated;
drop trigger if exists hospital_reviews_thanks on public.hospital_reviews;
create trigger hospital_reviews_thanks after insert on public.hospital_reviews for each row execute function public.trg_hospital_review_thanks();
