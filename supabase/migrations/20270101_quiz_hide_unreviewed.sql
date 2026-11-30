-- 確認前（pending）のAI作成の問題が、公開の国試ページ・キーワード検索・模試・印刷・IDの指定で見えていたのを直す。
--  - 回（第○回）を指定する所と、公開ページ・キーワード検索は、公式の問題（source = 'official'）だけにする
--  - IDで1問を読む・答える・課題に入れる所は、公式か、確認が済んだ（approved）問題だけにする
-- 長い定義を書き写して壊さないように、今の定義の決まった1か所に条件を足す。その場所がなければ、失敗して何も変えない。
do $do$
declare
  p record;
  v_def text;
  v_n integer;
begin
  for p in
    select * from (values
      ('quiz_public_exams', E'from public.quiz_questions q\n  group by', E'from public.quiz_questions q\n  where q.source = ''official''\n  group by'),
      ('quiz_public_list', E'where q.exam_no = p_exam\n   order by', E'where q.exam_no = p_exam and q.source = ''official''\n   order by'),
      ('quiz_public_question', 'and q.no = p_no;', 'and q.no = p_no and q.source = ''official'';'),
      ('quiz_public_explanation', 'and q.no = p_no;', 'and q.no = p_no and q.source = ''official'';'),
      ('quiz_list_questions_kw', E'where not q.excluded\n    and public.quiz_can_use()', E'where not q.excluded\n    and q.source = ''official''\n    and public.quiz_can_use()'),
      ('quiz_mode_counts_kw', E'where not q.excluded\n    and public.quiz_can_use()', E'where not q.excluded\n    and q.source = ''official''\n    and public.quiz_can_use()'),
      ('quiz_exam_questions', 'and not q.excluded and public.quiz_can_use()', 'and not q.excluded and q.source = ''official'' and public.quiz_can_use()'),
      ('quiz_print_exam', 'and q.session = p_session and public.quiz_can_use()', 'and q.session = p_session and q.source = ''official'' and public.quiz_can_use()'),
      ('quiz_grade', E'where q.exam_no = p_exam and q.session = p_session and not q.excluded\n    order by', E'where q.exam_no = p_exam and q.session = p_session and not q.excluded and q.source = ''official''\n    order by'),
      ('quiz_reveal', 'where q.id = p_question and public.quiz_can_use();', 'where q.id = p_question and public.quiz_can_use() and (q.source = ''official'' or q.review_status = ''approved'');'),
      ('quiz_answer', 'from public.quiz_questions where id = p_question;', 'from public.quiz_questions where id = p_question and (source = ''official'' or review_status = ''approved'');'),
      ('quiz_set_assignment_questions', 'join public.quiz_questions q on q.id = t.id and not q.excluded', 'join public.quiz_questions q on q.id = t.id and not q.excluded and (q.source = ''official'' or q.review_status = ''approved'')')
    ) as v(fn, old_text, new_text)
  loop
    -- 同じ名前の関数は1つだけのはず（2つ以上あれば、ここで失敗する）
    select pg_get_functiondef(oid) into strict v_def from pg_proc where pronamespace = 'public'::regnamespace and proname = p.fn;
    v_n := (length(v_def) - length(replace(v_def, p.old_text, ''))) / length(p.old_text);
    if v_n <> 1 then
      raise exception '%: 直す場所が % か所（1か所のはず）', p.fn, v_n;
    end if;
    execute replace(v_def, p.old_text, p.new_text);
  end loop;
end
$do$;
