-- /kokushi の公開ページ（過去問1問ずつ）に「いいね」「保存」を追加。
-- いいね: ログイン不要。端末ごとのanon_id（クライアントがlocalStorageに持つUUID）で重複だけ防ぐ。
-- 保存: ログイン必須。既存の quiz_progress.bookmarked（一問一答のブックマークと同じ列）をそのまま使う。

create table if not exists public.quiz_question_public_likes (
  exam_no smallint not null,
  session text not null check (session in ('am', 'pm')),
  no smallint not null,
  anon_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (exam_no, session, no, anon_id),
  foreign key (exam_no, session, no) references public.quiz_questions (exam_no, session, no) on delete cascade
);
alter table public.quiz_question_public_likes enable row level security;
revoke all on table public.quiz_question_public_likes from public, anon, authenticated;
grant all on table public.quiz_question_public_likes to service_role;

-- いいねの状態と件数（誰でも呼べる）
create or replace function public.quiz_public_like_status(p_exam integer, p_session text, p_no integer, p_anon_id uuid)
returns table(liked boolean, likes integer)
language sql stable security definer set search_path = public as $$
  select
    exists(
      select 1 from public.quiz_question_public_likes
      where exam_no = p_exam and session = p_session and no = p_no and anon_id = p_anon_id
    ),
    (
      select count(*)::integer from public.quiz_question_public_likes
      where exam_no = p_exam and session = p_session and no = p_no
    );
$$;
revoke execute on function public.quiz_public_like_status(integer, text, integer, uuid) from public;
grant execute on function public.quiz_public_like_status(integer, text, integer, uuid) to anon, authenticated;

-- いいねの付け外し（ログイン不要）
create or replace function public.quiz_public_toggle_like(p_exam integer, p_session text, p_no integer, p_anon_id uuid)
returns table(liked boolean, likes integer)
language plpgsql security definer set search_path = public as $$
declare
  v_liked boolean;
begin
  if not exists (select 1 from public.quiz_questions where exam_no = p_exam and session = p_session and no = p_no) then
    raise exception 'not found';
  end if;

  if exists (
    select 1 from public.quiz_question_public_likes
    where exam_no = p_exam and session = p_session and no = p_no and anon_id = p_anon_id
  ) then
    delete from public.quiz_question_public_likes
    where exam_no = p_exam and session = p_session and no = p_no and anon_id = p_anon_id;
    v_liked := false;
  else
    insert into public.quiz_question_public_likes (exam_no, session, no, anon_id) values (p_exam, p_session, p_no, p_anon_id);
    v_liked := true;
  end if;

  return query select v_liked, s.likes from public.quiz_public_like_status(p_exam, p_session, p_no, p_anon_id) as s;
end;
$$;
revoke execute on function public.quiz_public_toggle_like(integer, text, integer, uuid) from public;
grant execute on function public.quiz_public_toggle_like(integer, text, integer, uuid) to anon, authenticated;

-- 保存の状態（ログインしていれば）
create or replace function public.quiz_public_is_saved(p_exam integer, p_session text, p_no integer)
returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    (
      select p.bookmarked
      from public.quiz_progress p
      join public.quiz_questions q on q.id = p.question_id
      where p.user_id = (select auth.uid())
        and q.exam_no = p_exam and q.session = p_session and q.no = p_no
    ),
    false
  );
$$;
revoke execute on function public.quiz_public_is_saved(integer, text, integer) from public, anon;
grant execute on function public.quiz_public_is_saved(integer, text, integer) to authenticated;

-- 保存の付け外し（ログイン必須）
create or replace function public.quiz_public_toggle_save(p_exam integer, p_session text, p_no integer)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := (select auth.uid());
  v_qid uuid;
  v_new boolean;
begin
  if v_uid is null then
    raise exception 'ログインしてください';
  end if;

  select id into v_qid from public.quiz_questions where exam_no = p_exam and session = p_session and no = p_no;
  if v_qid is null then
    raise exception 'not found';
  end if;

  insert into public.quiz_progress (user_id, question_id, bookmarked)
  values (v_uid, v_qid, true)
  on conflict (user_id, question_id) do update
    set bookmarked = not public.quiz_progress.bookmarked, updated_at = now()
  returning bookmarked into v_new;

  return v_new;
end;
$$;
revoke execute on function public.quiz_public_toggle_save(integer, text, integer) from public, anon;
grant execute on function public.quiz_public_toggle_save(integer, text, integer) to authenticated;
