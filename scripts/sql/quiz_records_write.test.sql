-- 一問一答の記録（書き込み側）の確認。本番に何も残らないよう、begin … rollback の中で実行する。
--   移行（20270106）を当てる前: `begin; <このファイルの中身>; rollback;` の前に、移行ファイルの中身を入れる
--   当てたあと: `begin; <このファイルの中身>; rollback;`
-- 使い方は、docs/superpowers/plans/2026-12-02-quiz-records.md の「データベースの確認の方法」

-- 0. 表の権限（利用者から直接は読めない）と、引き継ぎの件数
do $$ begin
  assert to_regclass('public.quiz_progress_scope') is not null and to_regclass('public.quiz_review_queue') is not null, 'tables missing';
  assert not has_table_privilege('authenticated', 'public.quiz_progress_scope', 'select')
     and not has_table_privilege('authenticated', 'public.quiz_review_queue', 'select')
     and not has_table_privilege('anon', 'public.quiz_review_queue', 'select'), 'tables readable';
  assert (select count(*) from public.quiz_progress_scope where scope = 'unit') = (select count(*) from public.quiz_progress), 'backfill unit count';
  assert (select count(*) from public.quiz_progress_scope where scope = 'exam') = 0, 'exam must start empty';
  assert (select count(*) from public.quiz_review_queue) = (select count(*) from public.quiz_progress where last_correct is false), 'backfill queue count';
end $$;

-- 1. 確認用の利用者と問題（need=1 の公式の問題。まだ解いていないもの）
create temp table t (name text primary key, qid uuid, right_c int, wrong_a int, wrong_b int) on commit drop;
grant select on t to authenticated;
select set_config('t.u', (select id::text from public.users where account_type = 'student' order by created_at limit 1), true);
insert into t
select 'q' || row_number() over (order by q.id), q.id,
  (q.answers -> 0 ->> 0)::int,
  (select min(n) from generate_series(1, 5) n where n <> (q.answers -> 0 ->> 0)::int),
  (select max(n) from generate_series(1, 5) n where n <> (q.answers -> 0 ->> 0)::int)
from (
  select id, answers from public.quiz_questions
  where source = 'official' and not excluded and need = 1 and jsonb_array_length(answers) = 1 and jsonb_array_length(answers -> 0) = 1
    and exam_no = 60 and unit is not null
    and id not in (select question_id from public.quiz_progress where user_id = current_setting('t.u')::uuid)
    and id not in (select question_id from public.quiz_review_queue where user_id = current_setting('t.u')::uuid)
  order by id limit 4
) q;
do $$ begin assert (select count(*) from t) = 4, 'need 4 fresh questions'; end $$;

select set_config('request.jwt.claims', json_build_object('sub', current_setting('t.u'), 'role', 'authenticated')::text, true);
set local role authenticated;

-- 2. Q1: 科目で不正解 → 科目の記録と復習に入る。回の記録はない
do $$ declare q record; begin
  select * into q from t where name = 'q1';
  perform public.quiz_answer(q.qid, array[q.wrong_a], 'unit');
end $$;
reset role;
do $$ declare q record; begin
  select * into q from t where name = 'q1';
  assert (select attempts from public.quiz_progress_scope where user_id = current_setting('t.u')::uuid and question_id = q.qid and scope = 'unit') = 1, 'b: unit attempts';
  assert (select last_correct from public.quiz_progress_scope where user_id = current_setting('t.u')::uuid and question_id = q.qid and scope = 'unit') = false, 'b: unit last_correct';
  assert not exists (select 1 from public.quiz_progress_scope where user_id = current_setting('t.u')::uuid and question_id = q.qid and scope = 'exam'), 'b: no exam row';
  assert exists (select 1 from public.quiz_review_queue where user_id = current_setting('t.u')::uuid and question_id = q.qid), 'b: queued';
end $$;

-- 3. 続けて科目で正解 → 科目は正解になるが、復習には残る
set local role authenticated;
do $$ declare q record; begin
  select * into q from t where name = 'q1';
  perform public.quiz_answer(q.qid, array[q.right_c], 'unit');
end $$;
reset role;
do $$ declare q record; begin
  select * into q from t where name = 'q1';
  assert (select attempts from public.quiz_progress_scope where user_id = current_setting('t.u')::uuid and question_id = q.qid and scope = 'unit') = 2, 'c: unit attempts';
  assert (select last_correct from public.quiz_progress_scope where user_id = current_setting('t.u')::uuid and question_id = q.qid and scope = 'unit') = true, 'c: unit correct';
  assert exists (select 1 from public.quiz_review_queue where user_id = current_setting('t.u')::uuid and question_id = q.qid), 'c: still queued';
end $$;

-- 4. 復習で不正解 → 入ったまま。科目の記録は動かない。 復習で正解 → 消える
set local role authenticated;
do $$ declare q record; begin
  select * into q from t where name = 'q1';
  perform public.quiz_answer(q.qid, array[q.wrong_b], 'review');
end $$;
reset role;
do $$ declare q record; begin
  select * into q from t where name = 'q1';
  assert exists (select 1 from public.quiz_review_queue where user_id = current_setting('t.u')::uuid and question_id = q.qid), 'd: queued after wrong review';
  assert (select attempts from public.quiz_progress_scope where user_id = current_setting('t.u')::uuid and question_id = q.qid and scope = 'unit') = 2, 'd: unit untouched';
end $$;
set local role authenticated;
do $$ declare q record; begin
  select * into q from t where name = 'q1';
  perform public.quiz_answer(q.qid, array[q.right_c], 'review');
end $$;
reset role;
do $$ declare q record; begin
  select * into q from t where name = 'q1';
  assert not exists (select 1 from public.quiz_review_queue where user_id = current_setting('t.u')::uuid and question_id = q.qid), 'e: removed by correct review';
  assert (select attempts from public.quiz_progress where user_id = current_setting('t.u')::uuid and question_id = q.qid) = 4, 'e: overall attempts';
  assert (select attempts from public.quiz_progress_scope where user_id = current_setting('t.u')::uuid and question_id = q.qid and scope = 'unit') = 2, 'e: unit untouched';
end $$;

-- 5. 消えたあと、回で不正解 → 復習に戻る。回の記録ができる
set local role authenticated;
do $$ declare q record; begin
  select * into q from t where name = 'q1';
  perform public.quiz_answer(q.qid, array[q.wrong_a], 'exam');
end $$;
reset role;
do $$ declare q record; begin
  select * into q from t where name = 'q1';
  assert exists (select 1 from public.quiz_review_queue where user_id = current_setting('t.u')::uuid and question_id = q.qid), 'f: queued again';
  assert (select attempts from public.quiz_progress_scope where user_id = current_setting('t.u')::uuid and question_id = q.qid and scope = 'exam') = 1, 'f: exam row';
end $$;

-- 6. Q2: 5秒以内に、同じ答えを2回 → 二重に数えない
set local role authenticated;
do $$ declare q record; begin
  select * into q from t where name = 'q2';
  perform public.quiz_answer(q.qid, array[q.wrong_a], 'unit');
  perform public.quiz_answer(q.qid, array[q.wrong_a], 'unit');
end $$;
reset role;
do $$ declare q record; begin
  select * into q from t where name = 'q2';
  assert (select attempts from public.quiz_progress where user_id = current_setting('t.u')::uuid and question_id = q.qid) = 1, 'g: overall attempts';
  assert (select attempts from public.quiz_progress_scope where user_id = current_setting('t.u')::uuid and question_id = q.qid and scope = 'unit') = 1, 'g: unit attempts';
end $$;

-- 7. Q3: 古い呼び方（2引数）→ 動く。全体の記録は更新、科目・回の記録は増えない。復習には入る。 変な scope は断る
set local role authenticated;
do $$ declare q record; begin
  select * into q from t where name = 'q3';
  perform public.quiz_answer(q.qid, array[q.wrong_a]);
  begin
    perform public.quiz_answer(q.qid, array[q.wrong_b], 'bad');
    raise exception 'NOT_REJECTED';
  exception when others then
    assert sqlerrm = 'bad scope', sqlerrm;
  end;
end $$;
reset role;
do $$ declare q record; begin
  select * into q from t where name = 'q3';
  assert (select attempts from public.quiz_progress where user_id = current_setting('t.u')::uuid and question_id = q.qid) = 1, 'h: overall';
  assert not exists (select 1 from public.quiz_progress_scope where user_id = current_setting('t.u')::uuid and question_id = q.qid), 'h: no scope rows';
  assert exists (select 1 from public.quiz_review_queue where user_id = current_setting('t.u')::uuid and question_id = q.qid), 'h: queued';
end $$;

-- 8. 模擬試験の採点: 1問だけ不正解を選び、ほかは空欄 → 不正解の1問だけが復習に入る
select set_config('t.q4', (select qid::text from t where name = 'q4'), true), set_config('t.q4w', (select wrong_a::text from t where name = 'q4'), true);
select set_config('t.before', (select count(*)::text from public.quiz_review_queue where user_id = current_setting('t.u')::uuid), true),
       set_config('t.exam', (select exam_no::text from public.quiz_questions where id = current_setting('t.q4')::uuid), true),
       set_config('t.ses', (select session from public.quiz_questions where id = current_setting('t.q4')::uuid), true);
set local role authenticated;
do $$ declare q record; ex int; se text; begin
  select * into q from t where name = 'q4';
  -- q4 の回・午前午後は、特権で調べて渡す
  ex := current_setting('t.exam')::int; se := current_setting('t.ses');
  perform public.quiz_grade(ex, se, jsonb_build_object(q.qid::text, jsonb_build_array(q.wrong_a)), 1);
end $$;
reset role;
do $$ begin
  assert (select count(*) from public.quiz_review_queue where user_id = current_setting('t.u')::uuid) = current_setting('t.before')::int + 1, 'i: exactly one added';
  assert exists (select 1 from public.quiz_review_queue where user_id = current_setting('t.u')::uuid and question_id = current_setting('t.q4')::uuid), 'i: q4 queued';
end $$;

select 'GREEN' as result;
