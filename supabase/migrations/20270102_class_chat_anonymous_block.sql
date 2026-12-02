-- クラスのチャットで、学生をブロックすると、その学生の「匿名の質問」まで見えなくなり、
-- 記名の発言といっしょに消えるため、匿名の質問の書き手が分かってしまっていた（設計書で避けると決めたこと）。
-- 匿名の行は、ブロックでは隠さない（隠したいときは、1件ずつ「表示しない」を使う）。
-- 今の定義の決まった場所に条件を足す。場所の数が違えば、失敗して何も変えない。
do $do$
declare
  p record;
  v_def text;
  v_n integer;
  v_old constant text := 'not public.is_blocked_by_me(m.user_id)';
  v_new constant text := '(m.anonymous or not public.is_blocked_by_me(m.user_id))';
begin
  for p in select * from (values ('quiz_class_messages_list', 1), ('quiz_class_rooms', 2)) as v(fn, expected) loop
    select pg_get_functiondef(oid) into strict v_def from pg_proc where pronamespace = 'public'::regnamespace and proname = p.fn;
    v_n := (length(v_def) - length(replace(v_def, v_old, ''))) / length(v_old);
    if v_n <> p.expected then
      raise exception '%: 直す場所が % か所（% か所のはず）', p.fn, v_n, p.expected;
    end if;
    execute replace(v_def, v_old, v_new);
  end loop;
end
$do$;
