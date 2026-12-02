-- 一問一答: 科目・回の記録を分ける（読み出し側）。書き込み側は 20270106（表・答え合わせ・引き継ぎ）
--  - 科目の％・棒は quiz_progress_scope の 'unit'、回は 'exam' から数える
--  - 「復習」は quiz_review_queue（一度でも間違えて、復習の中でまだ正解していない問題）
--  - 「おまかせ」（p_mode = 'auto'）は、間違い → まだ解いていない → 正解済み の順に出す
--  - 範囲（p_unit / p_exam）がないとき（キーワード・保存・全範囲）は、全体の記録（quiz_progress）で判定する
-- 設計書: docs/superpowers/specs/2026-12-02-quiz-records-design.md

create or replace function public.quiz_list_questions(
  p_unit text default null, p_exam integer default null, p_mode text default 'all', p_limit integer default 20, p_shuffle boolean default true
)
returns table(id uuid, exam_no integer, session text, no integer, unit text, intro text, stem text, choices jsonb, need integer, image text, book_images jsonb, choices_in_image boolean, bookmarked boolean, last_correct boolean)
language sql stable security definer set search_path = ''
as $f$
  select q.id, q.exam_no::integer, q.session, q.no::integer, q.unit,
         q.intro, q.stem, q.choices, q.need::integer, q.image, q.book_images,
         q.choices_in_image, coalesce(p.bookmarked, false),
         case when sc.k is null then p.last_correct else s.last_correct end
  from (select case when p_unit is not null then 'unit' when p_exam is not null then 'exam' end as k) sc
  cross join public.quiz_questions q
  left join public.quiz_progress p on p.question_id = q.id and p.user_id = (select auth.uid())
  left join public.quiz_progress_scope s on s.question_id = q.id and s.user_id = (select auth.uid()) and s.scope = sc.k
  where not q.excluded
    and public.quiz_can_use()
    and q.source = 'official'
    and (p_unit is null or q.unit = p_unit)
    and (p_exam is null or q.exam_no = p_exam)
    and case p_mode
          when 'unanswered' then coalesce(case when sc.k is null then p.attempts else s.attempts end, 0) = 0
          when 'wrong' then exists (select 1 from public.quiz_review_queue r where r.user_id = (select auth.uid()) and r.question_id = q.id)
          when 'bookmarked' then coalesce(p.bookmarked, false)
          else true
        end
  order by
    case when p_mode = 'auto' then
      case when (case when sc.k is null then p.last_correct else s.last_correct end) is false then 0
           when coalesce(case when sc.k is null then p.attempts else s.attempts end, 0) = 0 then 1
           else 2 end
    end,
    case when p_shuffle then random() end, q.exam_no desc, q.session, q.no
  limit least(coalesce(p_limit, 300), 300);
$f$;

create or replace function public.quiz_mode_counts(p_unit text default null, p_exam integer default null)
returns table(all_count integer, unanswered integer, wrong integer, bookmarked integer)
language sql stable security definer set search_path = ''
as $f$
  select count(q.id)::integer,
         count(q.id) filter (where coalesce(case when sc.k is null then p.attempts else s.attempts end, 0) = 0)::integer,
         count(q.id) filter (where exists (select 1 from public.quiz_review_queue r where r.user_id = (select auth.uid()) and r.question_id = q.id))::integer,
         count(q.id) filter (where p.bookmarked)::integer
  from (select case when p_unit is not null then 'unit' when p_exam is not null then 'exam' end as k) sc
  cross join public.quiz_questions q
  left join public.quiz_progress p on p.question_id = q.id and p.user_id = (select auth.uid())
  left join public.quiz_progress_scope s on s.question_id = q.id and s.user_id = (select auth.uid()) and s.scope = sc.k
  where not q.excluded
    and public.quiz_can_use()
    and q.source = 'official'
    and (p_unit is null or q.unit = p_unit)
    and (p_exam is null or q.exam_no = p_exam);
$f$;

create or replace function public.quiz_list_units()
returns table(id text, name text, field text, sort integer, total integer, answered integer, correct integer)
language sql stable security definer set search_path = ''
as $f$
  select u.id, u.name, u.field, u.sort,
         count(q.id)::integer,
         count(s.question_id) filter (where s.attempts > 0)::integer,
         count(s.question_id) filter (where s.last_correct)::integer
  from public.quiz_units u
  left join public.quiz_questions q on q.unit = u.id and not q.excluded and q.source = 'official'
  left join public.quiz_progress_scope s on s.question_id = q.id and s.user_id = (select auth.uid()) and s.scope = 'unit'
  where public.quiz_can_use()
  group by u.id, u.name, u.field, u.sort
  order by u.sort;
$f$;

create or replace function public.quiz_list_exams()
returns table(exam_no integer, total integer, answered integer, correct integer)
language sql stable security definer set search_path = ''
as $f$
  select q.exam_no::integer,
         count(q.id)::integer,
         count(s.question_id) filter (where s.attempts > 0)::integer,
         count(s.question_id) filter (where s.last_correct)::integer
  from public.quiz_questions q
  left join public.quiz_progress_scope s on s.question_id = q.id and s.user_id = (select auth.uid()) and s.scope = 'exam'
  where not q.excluded and public.quiz_can_use() and q.source = 'official'
  group by q.exam_no
  order by q.exam_no desc;
$f$;

-- 一番上の「解いた・正解・正答率」用。どこで解いても数える全体の記録（quiz_progress）
create or replace function public.quiz_overall_progress()
returns table(total integer, answered integer, correct integer)
language sql stable security definer set search_path = ''
as $f$
  select count(q.id)::integer,
         count(p.question_id) filter (where p.attempts > 0)::integer,
         count(p.question_id) filter (where p.last_correct)::integer
  from public.quiz_questions q
  left join public.quiz_progress p on p.question_id = q.id and p.user_id = (select auth.uid())
  where not q.excluded and q.source = 'official' and public.quiz_can_use();
$f$;

-- 「復習」を科目ごとに解くための、科目ごとの件数（1問以上ある科目だけ）
create or replace function public.quiz_review_units()
returns table(id text, name text, field text, sort integer, wrong integer)
language sql stable security definer set search_path = ''
as $f$
  select u.id, u.name, u.field, u.sort, count(*)::integer
  from public.quiz_review_queue r
  join public.quiz_questions q on q.id = r.question_id and not q.excluded and q.source = 'official'
  join public.quiz_units u on u.id = q.unit
  where r.user_id = (select auth.uid()) and public.quiz_can_use()
  group by u.id, u.name, u.field, u.sort
  order by u.sort;
$f$;

revoke execute on function public.quiz_overall_progress(), public.quiz_review_units() from public, anon;
grant execute on function public.quiz_overall_progress(), public.quiz_review_units() to authenticated;
