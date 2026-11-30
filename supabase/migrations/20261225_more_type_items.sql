-- 施設の種類ごとの項目を、2つから6つに増やす（2026-11-30）。使える項目名を足すだけ（以前の名前は残すので、保存済みの回答はそのまま使える）
-- 画面の src/lib/reviewItems.ts の ITEM と揃える
create or replace function public.review_type_scores_ok(v jsonb)
returns boolean language sql immutable set search_path to ''
as $function$
  select case when jsonb_typeof(v) <> 'object' then false else not exists (
    select 1 from jsonb_each(v) e
    where e.key not in ('case_variety','teamwork','quota_ease','backup','study_support','career_path','time_per_patient','skill_up','doctor_relation','shift_fit','other_duty','management','care_teamwork','discretion','paperwork','user_life','travel_load','ride_along','oncall','pay_fairness','travel_support','child_time','family_support','specialty','body_load')
       or jsonb_typeof(e.value) <> 'number' or e.value::text !~ '^([1-9]|10)$'
  ) end;
$function$;
