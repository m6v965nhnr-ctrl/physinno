-- 通報がなかった所を足す: クラスのチャット（class_message）、プロフィール（profile。target_id は pt_profiles.user_id）、
-- PTへのレビュー（pt_review）、グループの名前・説明（group）。
-- あわせて、クラスのチャットは、ブロックした人の分を出さず、通報の画面からブロックできるように投稿者の ID を返す（匿名は返さない）。
-- 通報の関数は、20261206_report_new_content.sql の定義に、分岐を足したもの。
alter table public.reports drop constraint if exists reports_target_type_check;
alter table public.reports add constraint reports_target_type_check check (target_type = any (array['post','comment','message','group_message','hospital_review','internship_review','student_question','student_answer','exam_note','quiz_question','clinical_idea','training_method','profile_comment','job_posting','scout','org_post','hospital_question','hospital_answer','hospital_review_topic','class_message','profile','pt_review','group']));

create or replace function public.admin_list_reports(p_status text default 'open')
returns table(id uuid, target_type text, target_id uuid, reason text, detail text, status text, admin_note text, created_at timestamptz, reporter_email text, snippet text, link_path text)
language sql stable security definer set search_path = '' as $f$
  select
    r.id, r.target_type, r.target_id, r.reason, r.detail, r.status, r.admin_note, r.created_at,
    u.email,
    left(case r.target_type
      when 'post' then (select coalesce(nullif(p.title, ''), '') || ' ' || coalesce(p.content, '') from public.posts p where p.id = r.target_id)
      when 'comment' then (select c.content from public.comments c where c.id = r.target_id)
      when 'message' then (select m.content from public.messages m where m.id = r.target_id)
      when 'group_message' then (select g.content from public.group_messages g where g.id = r.target_id)
      when 'hospital_review' then (select h.comment from public.hospital_reviews h where h.id = r.target_id)
      when 'internship_review' then (select i.comment from public.internship_reviews i where i.id = r.target_id)
      when 'student_question' then (select sq.title || ' ' || sq.body from public.student_questions sq where sq.id = r.target_id)
      when 'student_answer' then (select sa.body from public.student_answers sa where sa.id = r.target_id)
      when 'quiz_question' then (select '第' || qq.exam_no || '回 ' || case qq.session when 'am' then '午前' else '午後' end || qq.no || ' ' || qq.stem from public.quiz_questions qq where qq.id = r.target_id)
      when 'clinical_idea' then (select ci.title || ' ' || ci.method from public.clinical_ideas ci where ci.id = r.target_id)
      when 'training_method' then (select tm.title || ' ' || tm.method from public.training_methods tm where tm.id = r.target_id)
      when 'exam_note' then (select coalesce(n.tendency, '') || ' ' || coalesce(n.recalled, '') || case when n.file_path is not null then ' [添付ファイルあり: ' || coalesce(n.file_name, '') || ']' else '' end from public.exam_notes n where n.id = r.target_id)
      when 'org_post' then (select op.body || case when jsonb_array_length(op.media) > 0 then ' [写真・動画 ' || jsonb_array_length(op.media) || '件]' else '' end from public.org_posts op where op.id = r.target_id)
      when 'hospital_question' then (select hq.body from public.hospital_questions hq where hq.id = r.target_id)
      when 'hospital_answer' then (select ha.body from public.hospital_answers ha where ha.id = r.target_id)
      when 'hospital_review_topic' then (select t.category || ' ' || t.body from public.hospital_review_topics t where t.id = r.target_id)
      when 'job_posting' then (select j.title || ' ' || coalesce(j.description, '') from public.job_postings j where j.id = r.target_id)
      when 'profile_comment' then (select pc.body from public.profile_comments pc where pc.id = r.target_id)
      when 'class_message' then (select cm.body from public.quiz_class_messages cm where cm.id = r.target_id)
      when 'profile' then (select coalesce(pp.full_name, '') || ' ' || coalesce(pp.biography, '') from public.pt_profiles pp where pp.user_id = r.target_id limit 1)
      when 'pt_review' then (select rv.comment from public.reviews rv where rv.id = r.target_id)
      when 'group' then (select g.name || ' ' || coalesce(g.description, '') from public.groups g where g.id = r.target_id)
    end, 300),
    case r.target_type
      when 'post' then '/posts/' || r.target_id::text
      when 'comment' then (select '/posts/' || c.post_id::text from public.comments c where c.id = r.target_id)
      when 'hospital_review' then (select '/hospitals/' || h.hospital_id::text from public.hospital_reviews h where h.id = r.target_id)
      when 'internship_review' then (select '/hospitals/' || i.hospital_id::text from public.internship_reviews i where i.id = r.target_id)
      when 'student_question' then '/student/questions/' || r.target_id::text
      when 'student_answer' then (select '/student/questions/' || sa.question_id::text from public.student_answers sa where sa.id = r.target_id)
      when 'quiz_question' then '/student/quiz'
      when 'clinical_idea' then (select '/ideas/' || ci.topic_slug from public.clinical_ideas ci where ci.id = r.target_id)
      when 'training_method' then (select '/training?region=' || tm.region from public.training_methods tm where tm.id = r.target_id)
      when 'exam_note' then (select '/student/exams/' || n.subject_id::text from public.exam_notes n where n.id = r.target_id)
      when 'org_post' then (select '/hospitals/' || o.hospital_id::text from public.org_posts op join public.organizations o on o.id = op.organization_id where op.id = r.target_id and o.hospital_id is not null)
      when 'hospital_question' then (select '/hospitals/' || hq.hospital_id::text from public.hospital_questions hq where hq.id = r.target_id)
      when 'hospital_answer' then (select '/hospitals/' || hq.hospital_id::text from public.hospital_answers ha join public.hospital_questions hq on hq.id = ha.question_id where ha.id = r.target_id)
      when 'hospital_review_topic' then (select '/hospitals/' || t.hospital_id::text from public.hospital_review_topics t where t.id = r.target_id)
      when 'job_posting' then '/jobs/' || r.target_id::text
      when 'profile' then (select '/pts/' || pp.id::text from public.pt_profiles pp where pp.user_id = r.target_id limit 1)
      when 'pt_review' then (select '/pts/' || rv.pt_id::text from public.reviews rv where rv.id = r.target_id)
      when 'group' then '/groups/' || r.target_id::text
      else null
    end
  from public.reports r
  left join public.users u on u.id = r.reporter_id
  where exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
    and (p_status = 'all' or r.status = p_status)
  order by r.created_at desc;
$f$;

create or replace function public.admin_resolve_report(p_id uuid, p_action text, p_note text default null)
returns text language plpgsql security definer set search_path = '' as $f$
declare
  r public.reports%rowtype;
begin
  if not exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())) then
    raise exception 'forbidden';
  end if;
  select * into r from public.reports where id = p_id;
  if not found then raise exception 'not found'; end if;

  if p_action = 'delete' then
    case r.target_type
      when 'post' then
        delete from public.comments where post_id = r.target_id;
        delete from public.likes where post_id = r.target_id;
        delete from public.notifications where post_id = r.target_id;
        delete from public.posts where id = r.target_id;
      when 'comment' then delete from public.comments where id = r.target_id;
      when 'message' then delete from public.messages where id = r.target_id;
      when 'group_message' then delete from public.group_messages where id = r.target_id;
      when 'hospital_review' then delete from public.hospital_reviews where id = r.target_id;
      when 'internship_review' then delete from public.internship_reviews where id = r.target_id;
      when 'student_question' then
        delete from public.notifications where question_id = r.target_id;
        delete from public.student_questions where id = r.target_id;
      when 'student_answer' then delete from public.student_answers where id = r.target_id;
      when 'exam_note' then delete from public.exam_notes where id = r.target_id;
      when 'clinical_idea' then delete from public.clinical_ideas where id = r.target_id;
      when 'training_method' then delete from public.training_methods where id = r.target_id;
      when 'org_post' then delete from public.org_posts where id = r.target_id;
      when 'hospital_question' then delete from public.hospital_questions where id = r.target_id;
      when 'hospital_answer' then delete from public.hospital_answers where id = r.target_id;
      when 'hospital_review_topic' then delete from public.hospital_review_topics where id = r.target_id;
      when 'job_posting' then delete from public.job_postings where id = r.target_id;
      when 'profile_comment' then delete from public.profile_comments where id = r.target_id;
      when 'class_message' then delete from public.quiz_class_messages where id = r.target_id;
      -- プロフィールは行を消さず、本人が書いた文と画像を空にする（アカウントと名前は残る）
      when 'profile' then
        update public.pt_profiles
           set biography = null, one_liner = null, profile_image = null, cover_image = null, why_pt = null,
               qualification_story = null, qualification_use = null, learning_now = null, strengths = null, interests = null
         where user_id = r.target_id;
      when 'pt_review' then delete from public.reviews where id = r.target_id;
      -- グループは消すと中の会話も消えるため、名前と説明だけを消す
      when 'group' then update public.groups set name = '（運営が名前を消しました）', description = null where id = r.target_id;
      when 'quiz_question' then null;
      else null;
    end case;
    update public.reports set status = 'resolved', admin_note = p_note, resolved_at = now() where id = p_id;
  elsif p_action = 'resolve' then
    update public.reports set status = 'resolved', admin_note = p_note, resolved_at = now() where id = p_id;
  elsif p_action = 'dismiss' then
    update public.reports set status = 'dismissed', admin_note = p_note, resolved_at = now() where id = p_id;
  else
    raise exception 'bad action';
  end if;
  return 'ok';
end
$f$;

create or replace function public.quiz_class_messages_list(p_class uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $f$
declare
  v_role text := public.quiz_class_role(p_class);
  v_uid uuid := (select auth.uid());
begin
  if v_role is null then
    return null;
  end if;
  return coalesce((
    select jsonb_agg(x order by x.created_at)
    from (
      select m.id, m.kind, m.body, m.created_at, m.reply_to, m.anonymous,
             (m.user_id = v_uid) as mine,
             -- 匿名の質問は、本人以外に、投稿者の ID も返さない
             case when m.anonymous and m.user_id <> v_uid then null else m.user_id end as author_id,
             (m.user_id = (select c.teacher_id from public.quiz_classes c where c.id = p_class)) as from_teacher,
             case
               when m.anonymous and m.user_id <> v_uid then null
               else coalesce(
                 (select p.full_name from public.pt_profiles p where p.user_id = m.user_id limit 1),
                 (select u.full_name from public.users u where u.id = m.user_id),
                 '（名前未設定）')
             end as author
      from public.quiz_class_messages m
      where m.class_id = p_class
        and not public.is_blocked_by_me(m.user_id)
      order by m.created_at desc
      limit 300
    ) x
  ), '[]'::jsonb);
end
$f$;
revoke execute on function public.quiz_class_messages_list(uuid) from public, anon;
grant execute on function public.quiz_class_messages_list(uuid) to authenticated;

create or replace function public.quiz_class_rooms()
returns jsonb
language sql stable security definer set search_path = ''
as $f$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'name', c.name,
    'last_at', (select max(m.created_at) from public.quiz_class_messages m where m.class_id = c.id and not public.is_blocked_by_me(m.user_id)),
    'last_text', (select m.body from public.quiz_class_messages m where m.class_id = c.id and not public.is_blocked_by_me(m.user_id) order by m.created_at desc limit 1)
  ) order by c.created_at desc), '[]'::jsonb)
  from public.quiz_classes c
  where not c.archived and (
    c.teacher_id = (select auth.uid())
    or exists (select 1 from public.quiz_class_members m where m.class_id = c.id and m.user_id = (select auth.uid()))
  );
$f$;
