-- セキュリティの強化と、口コミの「職種を非公開」（2026-11-29）

-- ① 職種を非公開にできる。非公開の口コミは、職種そのものを返さない（'hidden' という印だけ）
alter table public.hospital_reviews add column if not exists hide_profession boolean not null default false;

create or replace function public.get_hospital_review_professions(p_hospital uuid)
returns table(review_id uuid, profession text)
language sql
stable security definer
set search_path to ''
as $function$
  select r.id, case when r.hide_profession then 'hidden' when u.account_type = 'pt' then 'pt' else u.profession end
  from public.hospital_reviews r
  join public.users u on u.id = r.user_id
  where r.hospital_id = p_hospital and not public.is_blocked_by_me(r.user_id)
  order by r.created_at desc
  limit case when (select auth.uid()) is null then 3 end;
$function$;

-- ② 病院の表: 画面からは更新しないので、更新の権限を外す（採用情報は set_hospital_recruitment_info だけで変える）。
--    追加は、画面が使う列だけ（運営者 claimed_by・出どころ data_source などは、利用者が指定できない）
revoke insert, update on public.hospitals from anon, authenticated;
grant insert (facility_category, facility_type, name, prefecture, city, address, phone, email, website, size, created_by) on public.hospitals to authenticated;

-- 利用者の表は、登録のときにDBの処理が作る。画面から直接は作らない
revoke insert on public.users from anon, authenticated;

-- ③ リンクに、画面で実行される形（javascript: など）を保存させない
alter table public.hospitals drop constraint if exists hospitals_website_safe;
alter table public.hospitals add constraint hospitals_website_safe check (website is null or website !~* '^\s*(javascript|data|vbscript|file)\s*:') not valid;
alter table public.organizations drop constraint if exists organizations_website_safe;
alter table public.organizations add constraint organizations_website_safe check (website is null or website !~* '^\s*(javascript|data|vbscript|file)\s*:') not valid;

-- ④ いたずらの大量投稿を止める（利用者からの操作だけ。運営の取り込みには効かない）
create or replace function public.hospitals_client_guard()
returns trigger language plpgsql security definer set search_path to '' as $function$
begin
  if (select auth.uid()) is null then return new; end if;
  if char_length(btrim(coalesce(new.name, ''))) < 2 or char_length(new.name) > 150
     or char_length(coalesce(new.website, '')) > 500 or char_length(coalesce(new.address, '')) > 300
     or char_length(coalesce(new.city, '')) > 60 or char_length(coalesce(new.phone, '')) > 40 or char_length(coalesce(new.email, '')) > 200 then
    raise exception '入力が長すぎるか、短すぎます';
  end if;
  if (select count(*) from public.hospitals h where h.created_by = (select auth.uid()) and h.created_at > now() - interval '1 day') >= 5 then
    raise exception '施設の追加は、1日5件までの上限に達しました';
  end if;
  new.created_at := now();
  return new;
end $function$;
revoke all on function public.hospitals_client_guard() from public, anon, authenticated;
drop trigger if exists hospitals_client_guard on public.hospitals;
create trigger hospitals_client_guard before insert on public.hospitals for each row execute function public.hospitals_client_guard();

create or replace function public.hospital_reviews_guard()
returns trigger language plpgsql security definer set search_path to '' as $function$
begin
  if (select auth.uid()) is null then return new; end if;
  if tg_op = 'UPDATE' then
    -- 書いた人と施設は、あとから変えられない
    if new.user_id <> old.user_id or new.hospital_id <> old.hospital_id then
      raise exception '口コミの投稿者と施設は、変えられません';
    end if;
    new.created_at := old.created_at;
    return new;
  end if;
  -- 編集（同じ施設への上書き）は数えない。新しい口コミは、1日10件まで
  if not exists (select 1 from public.hospital_reviews r where r.user_id = new.user_id and r.hospital_id = new.hospital_id)
     and (select count(*) from public.hospital_reviews r where r.user_id = new.user_id and r.created_at > now() - interval '1 day') >= 10 then
    raise exception '口コミの投稿は、1日10件までの上限に達しました';
  end if;
  new.created_at := now();
  return new;
end $function$;
revoke all on function public.hospital_reviews_guard() from public, anon, authenticated;
drop trigger if exists hospital_reviews_guard on public.hospital_reviews;
create trigger hospital_reviews_guard before insert or update on public.hospital_reviews for each row execute function public.hospital_reviews_guard();

-- ⑤ 公開の画像・投稿の保管場所で、SVG（中にプログラムを書ける画像）などを受け付けない
update storage.buckets set allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif','image/avif']
 where id = 'profile-images';
update storage.buckets set allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif','image/avif','video/mp4','video/quicktime','video/webm','application/pdf']
 where id = 'post-media';
