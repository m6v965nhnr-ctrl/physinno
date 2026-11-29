-- 1件ごとの年収は、本人にだけ返す（ほかの人には、3件以上そろった平均だけを get_hospital_review_numbers / get_hospital_income_by_age で出す）。
-- 変えるのは annual_income の列だけ。引数・戻り値の型・権限は、そのまま。
create or replace function public.get_hospital_reviews(p_hospital_id uuid)
returns table(id uuid, hospital_id uuid, work_environment smallint, education_system smallint, salary smallint, overtime smallint, paid_leave smallint, openness smallint, overall_score smallint, comment text, is_anonymous boolean, created_at timestamp with time zone, is_mine boolean, women_friendly smallint, employment_type text, annual_income integer, monthly_overtime_hours integer, annual_holidays integer, age_band smallint)
language sql
stable security definer
set search_path to ''
as $function$
  select r.id, r.hospital_id, r.work_environment, r.education_system, r.salary,
         r.overtime, r.paid_leave, r.openness, r.overall_score, r.comment,
         r.is_anonymous, r.created_at,
         (r.user_id = (select auth.uid())) as is_mine,
         r.women_friendly, r.employment_type,
         case when r.user_id = (select auth.uid()) then r.annual_income end,
         r.monthly_overtime_hours, r.annual_holidays,
         case when r.user_id = (select auth.uid()) then r.age_band end
  from public.hospital_reviews r
  where r.hospital_id = p_hospital_id
    and not public.is_blocked_by_me(r.user_id)
  order by r.created_at desc
  limit case when (select auth.uid()) is null then 3 end;
$function$;
