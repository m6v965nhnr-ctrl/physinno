-- 一問一答: 科目・回の記録を分け、間違えた問題を「復習の入れ物」に入れる（書き込み側）。
--  - quiz_progress_scope: 科目（unit）・回（exam）それぞれの解いた記録。％や棒は、ここから数える（読み出し側は 20270107）
--  - quiz_review_queue: 一度でも間違えた問題。復習の中で正解したときだけ、消える
--  - quiz_progress は「全体の記録」として、今までどおり全部の解答を入れる（変えない）
-- 設計書: docs/superpowers/specs/2026-12-02-quiz-records-design.md

create table if not exists public.quiz_progress_scope (
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id uuid not null references public.quiz_questions (id) on delete cascade,
  scope text not null check (scope in ('unit', 'exam')),
  attempts integer not null default 0,
  correct_count integer not null default 0,
  last_correct boolean,
  updated_at timestamptz not null default now(),
  primary key (user_id, question_id, scope)
);
create index if not exists quiz_progress_scope_user_scope_idx on public.quiz_progress_scope (user_id, scope);
create index if not exists quiz_progress_scope_question_idx on public.quiz_progress_scope (question_id);
alter table public.quiz_progress_scope enable row level security;
revoke all on table public.quiz_progress_scope from public, anon, authenticated;
grant all on table public.quiz_progress_scope to service_role;

create table if not exists public.quiz_review_queue (
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id uuid not null references public.quiz_questions (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (user_id, question_id)
);
create index if not exists quiz_review_queue_question_idx on public.quiz_review_queue (question_id);
alter table public.quiz_review_queue enable row level security;
revoke all on table public.quiz_review_queue from public, anon, authenticated;
grant all on table public.quiz_review_queue to service_role;

-- 答え合わせ。p_scope: null（キーワード・保存など）/ 'unit'（科目）/ 'exam'（回）/ 'review'（復習）
-- 古い2引数の呼び出し（古いWeb・古いアプリ）は、p_scope が null のまま動く
drop function if exists public.quiz_answer(uuid, integer[]);
create or replace function public.quiz_answer(p_question uuid, p_choice integer[], p_scope text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_q public.quiz_questions;
  v_chosen jsonb;
  v_ok boolean;
  v_dupe boolean;
begin
  if v_uid is null or not public.quiz_can_use() then
    raise exception 'not allowed';
  end if;

  if p_scope is not null and p_scope not in ('unit', 'exam', 'review') then
    raise exception 'bad scope';
  end if;

  select * into v_q from public.quiz_questions where id = p_question and (source = 'official' or review_status = 'approved');
  if not found then
    raise exception 'not found';
  end if;

  select coalesce(to_jsonb(array_agg(x order by x)), '[]'::jsonb) into v_chosen
  from (select distinct x from unnest(p_choice) as x where x between 1 and 5) s;

  v_ok := exists (select 1 from jsonb_array_elements(v_q.answers) a where a = v_chosen);

  v_dupe := exists (
    select 1 from public.quiz_progress p
    where p.user_id = v_uid and p.question_id = p_question and p.last_choice = v_chosen
      and p.updated_at > now() - interval '5 seconds'
  );

  if not v_dupe then
    insert into public.quiz_progress (user_id, question_id, attempts, correct_count, last_correct, last_choice)
    values (v_uid, p_question, 1, case when v_ok then 1 else 0 end, v_ok, v_chosen)
    on conflict (user_id, question_id) do update
      set attempts = public.quiz_progress.attempts + 1,
          correct_count = public.quiz_progress.correct_count + case when v_ok then 1 else 0 end,
          last_correct = v_ok,
          last_choice = v_chosen,
          updated_at = now();

    -- 科目・回の記録（復習・キーワード・保存からの解答は、入れない）
    if p_scope in ('unit', 'exam') then
      insert into public.quiz_progress_scope (user_id, question_id, scope, attempts, correct_count, last_correct)
      values (v_uid, p_question, p_scope, 1, case when v_ok then 1 else 0 end, v_ok)
      on conflict (user_id, question_id, scope) do update
        set attempts = public.quiz_progress_scope.attempts + 1,
            correct_count = public.quiz_progress_scope.correct_count + case when v_ok then 1 else 0 end,
            last_correct = v_ok,
            updated_at = now();
    end if;

    -- 復習の入れ物: 間違えたら（どこで解いても）入る。出るのは、復習の中で正解したときだけ
    if not v_ok then
      insert into public.quiz_review_queue (user_id, question_id) values (v_uid, p_question) on conflict do nothing;
    elsif p_scope = 'review' then
      delete from public.quiz_review_queue where user_id = v_uid and question_id = p_question;
    end if;
  end if;

  return jsonb_build_object(
    'correct', v_ok,
    'answers', v_q.answers,
    'explanation', v_q.explanation,
    'explanation_source', v_q.explanation_source,
    'ref_url', v_q.ref_url
  );
end
$function$;
revoke execute on function public.quiz_answer(uuid, integer[], text) from public, anon;
grant execute on function public.quiz_answer(uuid, integer[], text) to authenticated;

-- 模擬試験の採点: 選んだ答えが不正解の問題を、復習の入れ物に入れる（空欄は入れない）。
-- 長い定義を書き写さず、今の定義の決まった1か所に足す。場所が1か所でなければ、失敗して何も変えない
do $do$
declare
  v_def text;
  v_old constant text := E'              updated_at = now();\n      end if;\n    else';
  v_new constant text := E'              updated_at = now();\n        if not v_ok then\n          insert into public.quiz_review_queue (user_id, question_id) values (v_uid, r.id) on conflict do nothing;\n        end if;\n      end if;\n    else';
  v_n integer;
begin
  select pg_get_functiondef(oid) into strict v_def from pg_proc where pronamespace = 'public'::regnamespace and proname = 'quiz_grade';
  v_n := (length(v_def) - length(replace(v_def, v_old, ''))) / length(v_old);
  if v_n <> 1 then
    raise exception 'quiz_grade: 直す場所が % か所（1か所のはず）', v_n;
  end if;
  execute replace(v_def, v_old, v_new);
end
$do$;

-- 今までの記録の引き継ぎ: 解いた記録は、科目に入れる（回は0から）。復習には、今、間違えたままの問題を入れる
insert into public.quiz_progress_scope (user_id, question_id, scope, attempts, correct_count, last_correct, updated_at)
select user_id, question_id, 'unit', attempts, correct_count, last_correct, updated_at from public.quiz_progress
on conflict (user_id, question_id, scope) do nothing;

insert into public.quiz_review_queue (user_id, question_id, added_at)
select user_id, question_id, updated_at from public.quiz_progress where last_correct is false
on conflict (user_id, question_id) do nothing;
