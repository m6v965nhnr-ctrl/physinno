-- 一問一答の記録（読み出し側）の確認。begin … rollback の中で実行する（書き込み側の表がある状態で）。
-- 確認用の利用者は、記録が1件もない学生。科目は、問題が少ない pt_geriatric。

do $$ begin
  assert to_regprocedure('public.quiz_overall_progress()') is not null, 'quiz_overall_progress missing';
  assert to_regprocedure('public.quiz_review_units()') is not null, 'quiz_review_units missing';
end $$;

select set_config('t.u', (select u.id::text from public.users u where u.account_type = 'student' and not exists (select 1 from public.quiz_progress p where p.user_id = u.id) order by u.created_at limit 1), true);
select set_config('request.jwt.claims', json_build_object('sub', current_setting('t.u'), 'role', 'authenticated')::text, true);

-- f. 記録が1件もない利用者: 0が返る。NaN の元（total = 0）にならない
set local role authenticated;
do $$ declare o record; begin
  select * into o from public.quiz_overall_progress();
  assert o.total > 0 and o.answered = 0 and o.correct = 0, 'f: overall ' || o::text;
  assert (select count(*) from public.quiz_list_units() where answered > 0 or correct > 0) = 0, 'f: units answered';
  assert (select count(*) from public.quiz_list_exams() where answered > 0 or correct > 0) = 0, 'f: exams answered';
  assert (select count(*) from public.quiz_review_units()) = 0, 'f: review units';
  assert (select wrong from public.quiz_mode_counts(null, null)) = 0, 'f: wrong count';
end $$;
reset role;

-- 準備: 科目 pt_geriatric の、自然な順の先頭6問
create temp table t (name text primary key, qid uuid, exam_no int, right_c int, wrong_a int) on commit drop;
grant select on t to authenticated;
insert into t
select 'q' || row_number() over (order by q.exam_no desc, q.session, q.no), q.id, q.exam_no,
  (q.answers -> 0 ->> 0)::int, (select min(n) from generate_series(1, 5) n where n <> (q.answers -> 0 ->> 0)::int)
from (select * from public.quiz_questions where unit = 'pt_geriatric' and source = 'official' and not excluded and need = 1
        and jsonb_array_length(answers) = 1 and jsonb_array_length(answers -> 0) = 1
      order by exam_no desc, session, no limit 6) q;
do $$ begin
  assert (select count(*) from t) = 6, 'need 6 questions';
  assert (select count(*) from public.quiz_questions where unit = 'pt_geriatric' and source = 'official' and not excluded) < 300, 'unit must be under the 300 limit';
end $$;
-- q1,q4 = 正解済み(C)、q2,q5 = 未回答(B)、q3,q6 = 間違い(A)。科目の記録・全体の記録・復習の入れ物を、直接入れる
insert into public.quiz_progress (user_id, question_id, attempts, correct_count, last_correct, last_choice)
select current_setting('t.u')::uuid, qid, 1, case when name in ('q1', 'q4') then 1 else 0 end, name in ('q1', 'q4'), '[1]'::jsonb from t where name in ('q1', 'q3', 'q4', 'q6');
insert into public.quiz_progress_scope (user_id, question_id, scope, attempts, correct_count, last_correct)
select current_setting('t.u')::uuid, qid, 'unit', 1, case when name in ('q1', 'q4') then 1 else 0 end, name in ('q1', 'q4') from t where name in ('q1', 'q3', 'q4', 'q6');
insert into public.quiz_review_queue (user_id, question_id) select current_setting('t.u')::uuid, qid from t where name in ('q3', 'q6');
update public.quiz_progress set bookmarked = true where user_id = current_setting('t.u')::uuid and question_id = (select qid from t where name = 'q4');
-- 回で解いた問題（科目とは別の記録）: 別の科目の1問を、回の記録に入れ、間違いとして復習にも入れる
create temp table x as select id as qid, exam_no, unit from public.quiz_questions where unit <> 'pt_geriatric' and unit is not null and source = 'official' and not excluded and exam_no = 60 order by id limit 1;
grant select on x to authenticated;
insert into public.quiz_progress (user_id, question_id, attempts, correct_count, last_correct, last_choice) select current_setting('t.u')::uuid, qid, 1, 0, false, '[1]'::jsonb from x;
insert into public.quiz_progress_scope (user_id, question_id, scope, attempts, correct_count, last_correct) select current_setting('t.u')::uuid, qid, 'exam', 1, 0, false from x;
insert into public.quiz_review_queue (user_id, question_id) select current_setting('t.u')::uuid, qid from x;

set local role authenticated;
-- b. 科目と回の記録が別: 科目の answered は4（q1,q3,q4,q6）、回の answered は、第60回に1
do $$ declare ex int; begin
  assert (select answered from public.quiz_list_units() where id = 'pt_geriatric') = 4, 'b: unit answered';
  assert (select correct from public.quiz_list_units() where id = 'pt_geriatric') = 2, 'b: unit correct';
  select exam_no into ex from x;
  assert (select answered from public.quiz_list_exams() where exam_no = ex) = 1, 'b: exam answered';
  assert (select sum(answered) from public.quiz_list_exams()) = 1, 'b: only one exam answer overall';
  assert (select sum(answered) from public.quiz_list_units() where id <> 'pt_geriatric') = 0, 'b: other units not touched by the exam answer';
end $$;
-- c. おまかせ: 間違い → 未回答 → 正解済み。上限が間違いより小さくても、間違いが先に来る
do $$ declare ids uuid[]; i3 int; i6 int; i2 int; i5 int; i1 int; i4 int; begin
  select array_agg(id order by ord) into ids from (select id, row_number() over () as ord from public.quiz_list_questions('pt_geriatric', null, 'auto', null, false)) s;
  select ord into i1 from (select id, row_number() over () as ord from public.quiz_list_questions('pt_geriatric', null, 'auto', null, false)) s where id = (select qid from t where name = 'q1');
  select ord into i2 from (select id, row_number() over () as ord from public.quiz_list_questions('pt_geriatric', null, 'auto', null, false)) s where id = (select qid from t where name = 'q2');
  select ord into i3 from (select id, row_number() over () as ord from public.quiz_list_questions('pt_geriatric', null, 'auto', null, false)) s where id = (select qid from t where name = 'q3');
  select ord into i4 from (select id, row_number() over () as ord from public.quiz_list_questions('pt_geriatric', null, 'auto', null, false)) s where id = (select qid from t where name = 'q4');
  select ord into i5 from (select id, row_number() over () as ord from public.quiz_list_questions('pt_geriatric', null, 'auto', null, false)) s where id = (select qid from t where name = 'q5');
  select ord into i6 from (select id, row_number() over () as ord from public.quiz_list_questions('pt_geriatric', null, 'auto', null, false)) s where id = (select qid from t where name = 'q6');
  assert i3 = 1 and i6 = 2, 'c: wrong first ' || i3 || ',' || i6;
  assert i2 < i5 and i5 < i1 and i1 < i4, 'c: unanswered then correct ' || i2 || ',' || i5 || ',' || i1 || ',' || i4;
  assert i6 < i2, 'c: wrong before unanswered';
  assert (select array_agg(id order by ord) from (select id, row_number() over () as ord from public.quiz_list_questions('pt_geriatric', null, 'auto', 2, false)) s) = array[(select qid from t where name = 'q3'), (select qid from t where name = 'q6')], 'c: limit 2 returns the wrong ones';
  assert (select last_correct from public.quiz_list_questions('pt_geriatric', null, 'auto', null, false) where id = (select qid from t where name = 'q3')) = false, 'c: last_correct from scope (wrong)';
  assert (select last_correct from public.quiz_list_questions('pt_geriatric', null, 'auto', null, false) where id = (select qid from t where name = 'q1')) = true, 'c: last_correct from scope (correct)';
end $$;
-- d. 今までの p_mode（古いWeb・古いアプリ）
do $$ declare n int; begin
  assert (select count(*) from public.quiz_list_questions('pt_geriatric', null, 'unanswered', null, false) where id in (select qid from t where name in ('q1', 'q3', 'q4', 'q6'))) = 0, 'd: unanswered excludes answered';
  assert (select count(*) from public.quiz_list_questions('pt_geriatric', null, 'unanswered', null, false) where id in (select qid from t where name in ('q2', 'q5'))) = 2, 'd: unanswered includes q2,q5';
  assert (select array_agg(id order by id) from public.quiz_list_questions('pt_geriatric', null, 'wrong', null, false)) = (select array_agg(qid order by qid) from t where name in ('q3', 'q6')), 'd: wrong + unit = queue in unit';
  assert (select count(*) from public.quiz_list_questions(null, null, 'wrong', null, false)) = 3, 'd: wrong overall = 3';
  assert (select array_agg(id) from public.quiz_list_questions(null, null, 'bookmarked', null, false)) = array[(select qid from t where name = 'q4')], 'd: bookmarked';
  select count(*) into n from public.quiz_list_questions('pt_geriatric', null, 'all', null, true); assert n > 6, 'd: all';
  select count(*) into n from public.quiz_list_questions(null, null, 'auto', 10, true); assert n = 10, 'd: auto without scope works';
end $$;
-- e, g. 数: 復習の数は入れ物の件数。科目ごとの件数の合計と同じ
do $$ declare c record; begin
  select * into c from public.quiz_mode_counts(null, null);
  assert c.wrong = 3, 'e: wrong overall ' || c.wrong;
  assert (select wrong from public.quiz_mode_counts('pt_geriatric', null)) = 2, 'e: wrong in unit';
  assert (select all_count - unanswered from public.quiz_mode_counts('pt_geriatric', null)) = 4, 'e: answered in unit via scope';
  assert (select all_count - unanswered from public.quiz_mode_counts(null, (select exam_no from x))) = 1, 'e: answered in exam via scope';
  assert (select sum(wrong) from public.quiz_review_units()) = c.wrong, 'g: review units sum';
  assert (select wrong from public.quiz_review_units() where id = 'pt_geriatric') = 2, 'g: geriatric = 2';
  assert (select answered from public.quiz_overall_progress()) = 5, 'overall answered (4 in unit + 1 in exam)';
  assert (select correct from public.quiz_overall_progress()) = 2, 'overall correct';
end $$;
-- h. 先生の画面・ランキング・連続日数は、今までどおり返る
do $$ begin
  perform * from public.quiz_streak();
  perform * from public.quiz_school_ranking();
end $$;
reset role;
do $$ declare t_id uuid; c_id uuid; begin
  select teacher_id, id into t_id, c_id from public.quiz_classes limit 1;
  if c_id is null then raise notice 'h: no class to test quiz_class_progress'; return; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', t_id, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform * from public.quiz_class_progress(c_id);
  reset role;
end $$;

select 'GREEN' as result;
