-- 資格の目標の種類に、作業療法士・言語聴覚士を足す（2026-11-30）。使える値を増やすだけで、以前の値はそのまま。
-- 画面の src/lib/qualificationCatalog.ts の QualificationKind と揃える
alter table public.qualification_targets drop constraint if exists qualification_targets_kind_check;
alter table public.qualification_targets add constraint qualification_targets_kind_check
  check (kind = any (array['registered','certified','specialist','ot_registered','ot_certified','ot_specialist','st_basic','st_senmon','st_certified']::text[]));
