-- 「参考になった」が 5・10・30・50・100 人に達したとき、書いた人へメールで知らせる。
-- 同じ口コミの同じ節目は、1回だけ（外して付け直しても、再送しない）。メールを止めている人には送らない。
create table if not exists public.review_milestones (
  review_id uuid not null references public.hospital_reviews(id) on delete cascade,
  milestone integer not null,
  sent_at timestamptz not null default now(),
  primary key (review_id, milestone)
);
alter table public.review_milestones enable row level security;
revoke all on public.review_milestones from anon, authenticated;

create or replace function public.set_my_email_notification_kind(p_kind text, p_enabled boolean)
returns void language plpgsql security definer set search_path to '' as $function$
begin
  if p_kind not in ('comment', 'message', 'follow', 'answer', 'reminder', 'workplace_question', 'review_thanks', 'review_milestone') then
    raise exception 'bad kind';
  end if;
  update public.users
     set email_notification_kinds = coalesce(email_notification_kinds, '{}'::jsonb) || jsonb_build_object(p_kind, p_enabled)
   where id = (select auth.uid());
end
$function$;

create or replace function public.notify_review_milestone(p_review uuid, p_author uuid, p_hospital uuid, p_count bigint)
returns void language plpgsql security definer set search_path to '' as $function$
declare v_email text; v_enabled boolean; v_kinds jsonb; v_url text; v_secret text; v_rows integer;
begin
  if p_count not in (5, 10, 30, 50, 100) then return; end if;
  insert into public.review_milestones (review_id, milestone) values (p_review, p_count) on conflict do nothing;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then return; end if;
  select u.email, u.email_notifications, u.email_notification_kinds into v_email, v_enabled, v_kinds from public.users u where u.id = p_author;
  if v_email is null or coalesce(v_enabled, false) = false or coalesce(v_kinds ->> 'review_milestone', 'true') = 'false' then return; end if;
  select value into v_url from public.app_config where key = 'notify_webhook_url';
  select value into v_secret from public.app_config where key = 'notify_webhook_secret';
  if v_url is null or v_secret is null then return; end if;
  insert into public.email_log (user_id, kind) values (p_author, 'review_milestone');
  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', v_secret),
    body := jsonb_build_object('to', v_email, 'kind', 'review_milestone', 'hospital_id', p_hospital, 'count', p_count),
    timeout_milliseconds := 10000
  );
end $function$;
revoke all on function public.notify_review_milestone(uuid, uuid, uuid, bigint) from public, anon, authenticated;

-- 付けたときに、節目なら知らせる（失敗しても、押した操作は止めない）
create or replace function public.set_review_helpful(p_review uuid, p_on boolean)
returns bigint language plpgsql security definer set search_path to '' as $function$
declare v_me uuid := (select auth.uid()); v_author uuid; v_hospital uuid; v_rows integer; v_count bigint;
begin
  if v_me is null then raise exception 'login required' using errcode = '42501'; end if;
  select r.user_id, r.hospital_id into v_author, v_hospital from public.hospital_reviews r where r.id = p_review;
  if v_author is null then raise exception 'not found' using errcode = 'P0002'; end if;
  if v_author = v_me then raise exception 'own review' using errcode = '42501'; end if;
  if public.is_blocked_between(v_author, v_me) then raise exception 'blocked' using errcode = '42501'; end if;

  if p_on then
    if (select count(*) from public.review_helpful h where h.user_id = v_me and h.created_at > now() - interval '1 day') >= 100 then
      raise exception 'too many' using errcode = '54000';
    end if;
    insert into public.review_helpful (review_id, user_id) values (p_review, v_me) on conflict do nothing;
    get diagnostics v_rows = row_count;
    if v_rows = 1 then
      begin
        perform public.notify_review_helpful(v_author, v_hospital);
      exception when others then
        raise warning 'review helpful notify failed: %', sqlerrm;
      end;
      begin
        perform public.notify_review_milestone(p_review, v_author, v_hospital, (select count(*) from public.review_helpful h where h.review_id = p_review));
      exception when others then
        raise warning 'review milestone mail failed: %', sqlerrm;
      end;
    end if;
  else
    delete from public.review_helpful h where h.review_id = p_review and h.user_id = v_me;
  end if;
  v_count := (select count(*) from public.review_helpful h where h.review_id = p_review);
  return v_count;
end $function$;
revoke all on function public.set_review_helpful(uuid, boolean) from public, anon;
grant execute on function public.set_review_helpful(uuid, boolean) to authenticated;
