-- 全体の平均年収も、3件以上に戻す（2件だと、投稿者どうしで相手の年収を計算できるため）。
create or replace function public.get_hospital_review_numbers(p_hospital uuid)
returns table(kind text, n bigint, avg_value numeric)
language sql
stable security definer
set search_path to ''
as $function$
  select k.kind, k.n, k.a from (
    select 'annual_income'::text kind, count(r.annual_income) n, round(avg(r.annual_income), 1) a from public.hospital_reviews r where r.hospital_id = p_hospital
    union all select 'monthly_overtime_hours', count(r.monthly_overtime_hours), round(avg(r.monthly_overtime_hours), 1) from public.hospital_reviews r where r.hospital_id = p_hospital
    union all select 'annual_holidays', count(r.annual_holidays), round(avg(r.annual_holidays), 1) from public.hospital_reviews r where r.hospital_id = p_hospital
    union all select 'women_friendly', count(r.women_friendly), round(avg(r.women_friendly), 2) from public.hospital_reviews r where r.hospital_id = p_hospital
  ) k where k.n >= 3;
$function$;
