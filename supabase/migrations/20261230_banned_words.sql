-- 不適切な言葉を含む投稿を、保存の前に断る（App Storeの審査で、利用者の投稿があるアプリに求められる）。
-- 語は少ない一覧から始め、運営が Supabase の画面で public.banned_words に足す・消す。医療・解剖の言葉は断らない。
-- 更新では、値が変わった列だけを調べる（前からある行の、別の列の更新は止めない）。

create table if not exists public.banned_words (
  word text primary key check (char_length(btrim(word)) >= 2)
);
alter table public.banned_words enable row level security;
revoke all on table public.banned_words from public, anon, authenticated;
grant all on table public.banned_words to service_role;

insert into public.banned_words (word) values
  ('死ね'), ('氏ね'), ('殺すぞ'), ('ころすぞ'), ('ぶっ殺'), ('ぶっころ'), ('キチガイ'), ('きちがい'), ('ガイジ'),
  ('レイプする'), ('犯すぞ'), ('セックスしよう'), ('fuck you')
on conflict do nothing;

create schema if not exists private;

-- 全角と半角、大文字と小文字をそろえて、部分一致で調べる（空白は消さない。消すと、関係ない言葉どうしがつながるため）
create or replace function private.has_banned_word(p_text text)
returns boolean
language sql stable security definer set search_path = ''
as $f$
  select p_text is not null and exists (
    select 1 from public.banned_words w
    where position(lower(normalize(w.word, NFKC)) in lower(normalize(p_text, NFKC))) > 0
  );
$f$;
revoke execute on function private.has_banned_word(text) from public;

-- 引数は、調べる列の名前
create or replace function private.reject_banned_words()
returns trigger
language plpgsql security definer set search_path = ''
as $f$
declare
  v_new jsonb := to_jsonb(new);
  v_old jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) end;
  v_col text;
begin
  foreach v_col in array tg_argv loop
    continue when tg_op = 'UPDATE' and (v_new ->> v_col) is not distinct from (v_old ->> v_col);
    if private.has_banned_word(v_new ->> v_col) then
      -- この文は、画面側（src/lib/supabase.ts）が、そのまま利用者に出す。変えるときは両方を直す
      raise exception '不適切な表現が含まれているため、投稿できません';
    end if;
  end loop;
  return new;
end
$f$;
revoke execute on function private.reject_banned_words() from public;

do $$
declare
  t record;
begin
  for t in
    select * from (values
      ('posts', array['title','content','case_title','conference_name']),
      ('comments', array['content']),
      ('messages', array['content']),
      ('group_messages', array['content']),
      ('groups', array['name','description']),
      ('hospital_reviews', array['comment']),
      ('internship_reviews', array['comment']),
      ('reviews', array['comment']),
      ('hospital_review_topics', array['body']),
      ('hospital_questions', array['body']),
      ('hospital_answers', array['body']),
      ('student_questions', array['title','body']),
      ('student_answers', array['body']),
      ('quiz_class_messages', array['body']),
      ('profile_comments', array['body']),
      ('scout_messages', array['body']),
      ('org_posts', array['body']),
      ('exam_notes', array['tendency','recalled']),
      ('exam_subjects', array['name']),
      ('clinical_ideas', array['title','goal','method','points','patient_traits','impressions','refs']),
      ('training_methods', array['title','purpose','body_position','equipment','method','points']),
      ('pt_profiles', array['full_name','biography','one_liner','why_pt','qualification_story','qualification_use','learning_now','strengths','interests']),
      ('teacher_profiles', array['school_name','faculty','department']),
      ('job_postings', array['title','description','requirements','benefits']),
      ('organizations', array['name','description']),
      -- ポートフォリオ（公開できる項目）
      ('achievements', array['title','memo','conference_name']),
      ('career_goals', array['title','description']),
      ('certifications', array['name','issuing_body']),
      ('education_history', array['school_name','faculty','major','thesis_title','thesis_summary','advisor_name']),
      ('hospital_activities', array['title','description']),
      ('language_skills', array['language','certification_name','score']),
      ('skills', array['name']),
      ('teaching_experiences', array['title','description']),
      ('work_history', array['workplace','department','position']),
      ('qualification_targets', array['name'])
    ) as v(tbl, cols)
  loop
    execute format('drop trigger if exists reject_banned_words on public.%I', t.tbl);
    execute format(
      'create trigger reject_banned_words before insert or update on public.%I for each row execute function private.reject_banned_words(%s)',
      t.tbl, (select string_agg(quote_literal(c), ', ') from unnest(t.cols) c));
  end loop;
end $$;
