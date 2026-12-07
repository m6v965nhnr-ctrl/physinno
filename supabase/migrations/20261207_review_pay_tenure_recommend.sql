-- 口コミに、月額・ボーナス・在籍期間（開始年・終了年）・おすすめタイプ（複数選択）を足す（すべて任意）。
-- 表の権限は表ごとの grant なので、新しい列にも効く（20261224と同じ考え方）。
alter table public.hospital_reviews
  add column if not exists monthly_income integer check (monthly_income between 5 and 300),
  add column if not exists bonus_amount integer check (bonus_amount between 0 and 500),
  add column if not exists tenure_start_year smallint check (tenure_start_year between 1990 and 2100),
  add column if not exists tenure_end_year smallint check (tenure_end_year between 1990 and 2100),
  add column if not exists recommend_tags text[] not null default '{}'::text[]
    check (recommend_tags <@ array['仕事内容重視','給与重視','ワークライフバランス重視','安定重視','人間関係重視','成長・スキルアップ重視']::text[]);

-- 月収・ボーナスも、年収と同じく3件以上そろった項目だけ平均を返す（個人が特定されないように）
drop function if exists public.get_hospital_review_numbers(uuid);
create function public.get_hospital_review_numbers(p_hospital uuid)
returns table(kind text, n bigint, avg_value numeric)
language sql stable security definer set search_path to '' as $function$
  select k.kind, k.n, k.a from (
    select 'annual_income'::text kind, count(r.annual_income) n, round(avg(r.annual_income), 1) a from public.hospital_reviews r where r.hospital_id = p_hospital
    union all select 'monthly_overtime_hours', count(r.monthly_overtime_hours), round(avg(r.monthly_overtime_hours), 1) from public.hospital_reviews r where r.hospital_id = p_hospital
    union all select 'annual_holidays', count(r.annual_holidays), round(avg(r.annual_holidays), 1) from public.hospital_reviews r where r.hospital_id = p_hospital
    union all select 'women_friendly', count(r.women_friendly), round(avg(r.women_friendly), 2) from public.hospital_reviews r where r.hospital_id = p_hospital
    union all select 'monthly_income', count(r.monthly_income), round(avg(r.monthly_income), 1) from public.hospital_reviews r where r.hospital_id = p_hospital
    union all select 'bonus_amount', count(r.bonus_amount), round(avg(r.bonus_amount), 1) from public.hospital_reviews r where r.hospital_id = p_hospital
  ) k where k.n >= 3;
$function$;
revoke all on function public.get_hospital_review_numbers(uuid) from public;
grant execute on function public.get_hospital_review_numbers(uuid) to anon, authenticated;

-- 口コミ1件ごとの追加の回答に、月額・ボーナス・在籍期間・おすすめタイプを足す
drop function if exists public.get_hospital_review_extras(uuid);
create function public.get_hospital_review_extras(p_hospital uuid)
returns table(review_id uuid, recommend smallint, daily_units_band smallint, record_timing smallint, type_scores jsonb, monthly_income integer, bonus_amount integer, tenure_start_year smallint, tenure_end_year smallint, recommend_tags text[])
language sql stable security definer set search_path to '' as $function$
  select r.id, r.recommend, r.daily_units_band, r.record_timing, r.type_scores,
         r.monthly_income, r.bonus_amount, r.tenure_start_year, r.tenure_end_year, r.recommend_tags
  from public.hospital_reviews r
  where r.hospital_id = p_hospital and not public.is_blocked_by_me(r.user_id)
  order by r.created_at desc
  limit case when (select auth.uid()) is null then 3 end;
$function$;
revoke all on function public.get_hospital_review_extras(uuid) from public;
grant execute on function public.get_hospital_review_extras(uuid) to anon, authenticated;
