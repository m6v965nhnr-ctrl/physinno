-- 施設の「全体の平均年収」は、年収の回答が2件以上で出す（ほかの項目は、これまでどおり3件以上）。
-- 変えるのは絞り込みの条件だけ。引数・戻り値の型・権限は、そのまま。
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
  ) k where k.n >= case when k.kind = 'annual_income' then 2 else 3 end;
$function$;
