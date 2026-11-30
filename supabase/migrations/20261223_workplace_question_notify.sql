-- 職場への質問を、その職場に口コミを書いた人へ知らせる。口コミがない職場の質問は、あとで口コミを書いた人へ知らせる。
-- あわせて、作業療法士・言語聴覚士も、職場の質問を読み書きできるようにする（知らせを受けても読めないのを防ぐ）。

-- ① 読み書きできる人に、OT・ST（is_rehab_pro）を加える
drop policy if exists hospital_questions_insert on public.hospital_questions;
create policy hospital_questions_insert on public.hospital_questions for insert to authenticated
  with check (user_id = (select auth.uid()) and (public.is_rehab_pro((select auth.uid())) or exists (select 1 from public.users u where u.id = (select auth.uid()) and u.account_type = 'student')));
drop policy if exists hospital_answers_insert on public.hospital_answers;
create policy hospital_answers_insert on public.hospital_answers for insert to authenticated
  with check (user_id = (select auth.uid()) and (public.is_rehab_pro((select auth.uid())) or exists (select 1 from public.users u where u.id = (select auth.uid()) and u.account_type = 'student')));

create or replace function public.list_hospital_questions(p_hospital uuid, p_limit integer default 30)
returns table(id uuid, body text, author_name text, created_at timestamp with time zone, is_mine boolean, answers jsonb)
language sql stable security definer set search_path to '' as $function$
  select q.id, q.body,
         case when q.is_anonymous then null else (select p.full_name from public.pt_profiles p where p.user_id = q.user_id limit 1) end,
         q.created_at, (q.user_id = (select auth.uid())),
         coalesce((select jsonb_agg(jsonb_build_object(
             'id', a.id, 'body', a.body, 'is_worker', a.is_worker, 'created_at', a.created_at,
             'is_mine', a.user_id = (select auth.uid()),
             'author_name', case when a.is_anonymous then null else (select p.full_name from public.pt_profiles p where p.user_id = a.user_id limit 1) end
           ) order by a.created_at)
           from public.hospital_answers a where a.question_id = q.id and not public.is_blocked_by_me(a.user_id)), '[]'::jsonb)
  from public.hospital_questions q
  where q.hospital_id = p_hospital
    and exists (select 1 from public.users u where u.id = (select auth.uid()) and (u.account_type in ('pt', 'student') or u.profession in ('ot', 'st')))
    and not public.is_blocked_by_me(q.user_id)
  order by q.created_at desc
  limit least(greatest(p_limit, 1), 100);
$function$;

-- ② 1人に知らせる（お知らせ＋メール）。同じ職場は1日1回まで。メールは1人1日3通まで。メールに職場の名前・質問した人は入れない
create or replace function public.notify_workplace_question(p_user uuid, p_hospital uuid)
returns void language plpgsql security definer set search_path to '' as $function$
declare v_email text; v_enabled boolean; v_kinds jsonb; v_url text; v_secret text;
begin
  if exists (select 1 from public.notifications n where n.user_id = p_user and n.type = 'workplace_question' and n.hospital_id = p_hospital and n.created_at > now() - interval '1 day') then
    return;
  end if;
  insert into public.notifications (user_id, actor_id, type, hospital_id, is_read) values (p_user, null, 'workplace_question', p_hospital, false);

  select u.email, u.email_notifications, u.email_notification_kinds into v_email, v_enabled, v_kinds from public.users u where u.id = p_user;
  if v_email is null or coalesce(v_enabled, false) = false or coalesce(v_kinds ->> 'workplace_question', 'true') = 'false' then return; end if;
  if (select count(*) from public.email_log l where l.user_id = p_user and l.kind = 'workplace_question' and l.sent_at > now() - interval '1 day') >= 3 then return; end if;
  select value into v_url from public.app_config where key = 'notify_webhook_url';
  select value into v_secret from public.app_config where key = 'notify_webhook_secret';
  if v_url is null or v_secret is null then return; end if;
  insert into public.email_log (user_id, kind) values (p_user, 'workplace_question');
  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', v_secret),
    body := jsonb_build_object('to', v_email, 'kind', 'workplace_question', 'hospital_id', p_hospital),
    timeout_milliseconds := 10000
  );
end $function$;
revoke all on function public.notify_workplace_question(uuid, uuid) from public, anon, authenticated;

-- どちらかがブロックしている相手には知らせない
create or replace function public.is_blocked_between(a uuid, b uuid)
returns boolean language sql stable security definer set search_path to '' as $function$
  select exists (select 1 from public.user_blocks k where (k.blocker_id = a and k.blocked_id = b) or (k.blocker_id = b and k.blocked_id = a));
$function$;
revoke all on function public.is_blocked_between(uuid, uuid) from public, anon, authenticated;

-- ③ 質問が投稿されたら、その職場に口コミを書いた人へ。通知に失敗しても、質問の投稿は止めない
create or replace function public.trg_hospital_question_notify()
returns trigger language plpgsql security definer set search_path to '' as $function$
declare r record;
begin
  for r in select distinct x.user_id from public.hospital_reviews x
           where x.hospital_id = new.hospital_id and x.user_id <> new.user_id and not public.is_blocked_between(x.user_id, new.user_id)
           limit 50 loop
    begin
      perform public.notify_workplace_question(r.user_id, new.hospital_id);
    exception when others then
      raise warning 'workplace question notify failed: %', sqlerrm;
    end;
  end loop;
  return new;
end $function$;
revoke all on function public.trg_hospital_question_notify() from public, anon, authenticated;
drop trigger if exists hospital_questions_notify on public.hospital_questions;
create trigger hospital_questions_notify after insert on public.hospital_questions for each row execute function public.trg_hospital_question_notify();

-- ④ 新しい口コミを書いた人へ。その職場に、まだ答えのない質問があれば知らせる（編集では呼ばれない）
create or replace function public.trg_hospital_review_question_notify()
returns trigger language plpgsql security definer set search_path to '' as $function$
begin
  begin
    if exists (select 1 from public.hospital_questions q
               where q.hospital_id = new.hospital_id and q.user_id <> new.user_id and q.created_at > now() - interval '1 year'
                 and not public.is_blocked_between(q.user_id, new.user_id)
                 and not exists (select 1 from public.hospital_answers a where a.question_id = q.id)) then
      perform public.notify_workplace_question(new.user_id, new.hospital_id);
    end if;
  exception when others then
    raise warning 'workplace question notify failed: %', sqlerrm;
  end;
  return new;
end $function$;
revoke all on function public.trg_hospital_review_question_notify() from public, anon, authenticated;
drop trigger if exists hospital_reviews_question_notify on public.hospital_reviews;
create trigger hospital_reviews_question_notify after insert on public.hospital_reviews for each row execute function public.trg_hospital_review_question_notify();

-- ⑤ メール通知の種類に追加（本人がオフにできる）
create or replace function public.set_my_email_notification_kind(p_kind text, p_enabled boolean)
returns void language plpgsql security definer set search_path to '' as $function$
begin
  if p_kind not in ('comment', 'message', 'follow', 'answer', 'reminder', 'workplace_question') then
    raise exception 'bad kind';
  end if;
  update public.users
     set email_notification_kinds = coalesce(email_notification_kinds, '{}'::jsonb) || jsonb_build_object(p_kind, p_enabled)
   where id = (select auth.uid());
end
$function$;
