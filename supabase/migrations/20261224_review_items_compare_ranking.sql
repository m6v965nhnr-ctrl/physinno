-- 口コミの項目の追加と、比較・ランキング（2026-11-30）。列と関数を足すだけ（既存の列・関数は変えない）。
--   recommend: 人に紹介できる（10点）／daily_units_band・record_timing: 1日の単位数の幅と、記録の時間（任意）
--   type_scores: 施設の種類ごとの項目（任意・10点）。使える名前は、下の関数に書いたものだけ
-- 表の権限は表ごとの grant なので、新しい列にも効く。行の直接の読み取りは、これまでどおり本人の行だけ。

create or replace function public.review_type_scores_ok(v jsonb)
returns boolean language sql immutable set search_path to ''
as $function$
  select case when jsonb_typeof(v) <> 'object' then false else not exists (
    select 1 from jsonb_each(v) e
    where e.key not in ('case_variety','teamwork','time_per_patient','skill_up','care_teamwork','discretion','travel_load','backup','child_time','family_support')
       or jsonb_typeof(e.value) <> 'number' or e.value::text !~ '^([1-9]|10)$'
  ) end;
$function$;
grant execute on function public.review_type_scores_ok(jsonb) to anon, authenticated;

alter table public.hospital_reviews add column if not exists recommend smallint check (recommend between 1 and 10);
alter table public.hospital_reviews add column if not exists daily_units_band smallint check (daily_units_band between 1 and 5);
alter table public.hospital_reviews add column if not exists record_timing smallint check (record_timing between 1 and 3);
alter table public.hospital_reviews add column if not exists type_scores jsonb not null default '{}'::jsonb;
alter table public.hospital_reviews drop constraint if exists hospital_reviews_type_scores_ok;
alter table public.hospital_reviews add constraint hospital_reviews_type_scores_ok check (public.review_type_scores_ok(type_scores));

-- 施設の種類のまとまり（画面の src/lib/reviewItems.ts の facilityGroup と同じ分け方）
create or replace function public.facility_group(p_category text, p_type text)
returns text language sql immutable set search_path to ''
as $function$
  select case p_category
    when '病院・医療機関' then case when p_type = 'クリニック・診療所' then 'clinic' else 'hospital' end
    when '介護・高齢者福祉施設' then 'care'
    when '訪問・在宅分野' then 'home'
    when '小児・障害福祉分野' then 'child'
  end;
$function$;
revoke all on function public.facility_group(text, text) from public, anon, authenticated;

-- 1件の口コミを「項目, 点数」の行にする（集計の内側だけで使う）
create or replace function public.review_item_scores(r public.hospital_reviews)
returns table(item text, score integer) language sql immutable set search_path to ''
as $function$
  select * from (values
    ('overall_score', r.overall_score::integer), ('work_environment', r.work_environment::integer),
    ('education_system', r.education_system::integer), ('salary', r.salary::integer), ('overtime', r.overtime::integer),
    ('paid_leave', r.paid_leave::integer), ('openness', r.openness::integer),
    ('women_friendly', r.women_friendly::integer), ('recommend', r.recommend::integer)
  ) as v(item, score)
  union all
  select e.key, (e.value #>> '{}')::integer from jsonb_each(r.type_scores) e;
$function$;
revoke all on function public.review_item_scores(public.hospital_reviews) from public, anon, authenticated;

-- 口コミ1件ごとの追加の回答。見える範囲は、口コミ一覧と同じ（ブロックした人は除く・ログインなしは新しい3件まで）
create or replace function public.get_hospital_review_extras(p_hospital uuid)
returns table(review_id uuid, recommend smallint, daily_units_band smallint, record_timing smallint, type_scores jsonb)
language sql stable security definer set search_path to ''
as $function$
  select r.id, r.recommend, r.daily_units_band, r.record_timing, r.type_scores
  from public.hospital_reviews r
  where r.hospital_id = p_hospital and not public.is_blocked_by_me(r.user_id)
  order by r.created_at desc
  limit case when (select auth.uid()) is null then 3 end;
$function$;
revoke all on function public.get_hospital_review_extras(uuid) from public;
grant execute on function public.get_hospital_review_extras(uuid) to anon, authenticated;

-- 単位数・記録の時間の集計（どの答えが何件か）。誰の答えかは返さない
create or replace function public.get_hospital_rehab_summary(p_hospital uuid)
returns table(kind text, value smallint, n bigint)
language sql stable security definer set search_path to ''
as $function$
  select x.kind, x.value, count(*)
  from public.hospital_reviews r
  cross join lateral (values ('units', r.daily_units_band), ('record', r.record_timing)) as x(kind, value)
  where r.hospital_id = p_hospital and x.value is not null
  group by x.kind, x.value
  order by x.kind, count(*) desc, x.value;
$function$;
revoke all on function public.get_hospital_rehab_summary(uuid) from public;
grant execute on function public.get_hospital_rehab_summary(uuid) to anon, authenticated;

-- 項目ごとの平均（全体 'all' と、職種別）。職種を非公開にした口コミは、職種別には入れない。年収などの数字は扱わない
create or replace function public.get_hospital_scores_by_profession(p_hospital uuid)
returns table(grp text, item text, n bigint, avg_score numeric)
language sql stable security definer set search_path to ''
as $function$
  with base as (
    select s.item, s.score,
      case when r.hide_profession then null when u.account_type = 'pt' then 'pt' else u.profession end as prof
    from public.hospital_reviews r
    join public.users u on u.id = r.user_id
    cross join lateral public.review_item_scores(r) s
    where r.hospital_id = p_hospital and s.score is not null
  )
  select 'all', item, count(*), round(avg(score), 1) from base group by item
  union all
  select prof, item, count(*), round(avg(score), 1) from base where prof in ('pt','ot','st') group by prof, item;
$function$;
revoke all on function public.get_hospital_scores_by_profession(uuid) from public;
grant execute on function public.get_hospital_scores_by_profession(uuid) to anon, authenticated;

-- 項目ごとのランキング。上位10施設まで（下の順位が分かる使い方はしない）
create or replace function public.list_review_ranking(p_item text, p_profession text default null, p_group text default null)
returns table(id uuid, name text, prefecture text, city text, facility_type text, review_count bigint, avg_score numeric)
language sql stable security definer set search_path to ''
as $function$
  select h.id, h.name, h.prefecture, h.city, h.facility_type, count(*), round(avg(s.score), 1)
  from public.hospital_reviews r
  join public.hospitals h on h.id = r.hospital_id
  join public.users u on u.id = r.user_id
  cross join lateral public.review_item_scores(r) s
  where s.item = p_item and s.score is not null
    and (p_group is null or public.facility_group(h.facility_category, h.facility_type) = p_group)
    and (p_profession is null or (not r.hide_profession and (case when u.account_type = 'pt' then 'pt' else u.profession end) = p_profession))
  group by h.id
  order by avg(s.score) desc, count(*) desc, max(r.created_at) desc
  limit 10;
$function$;
revoke all on function public.list_review_ranking(text, text, text) from public;
grant execute on function public.list_review_ranking(text, text, text) to anon, authenticated;
