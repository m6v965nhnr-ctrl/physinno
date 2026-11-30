-- 通報が来たら、運営（admin_users）にメールする。通報の詳しい内容・通報した人は送らない。
-- 送信口は /api/notify-email（kind = report）。先に Web を公開してから、このファイルを適用する。
-- 1人あたり、24時間に20通まで。知らせるのに失敗しても、通報の保存は止めない。
create or replace function public.trg_report_notify()
returns trigger
language plpgsql security definer set search_path = ''
as $f$
declare
  r record;
  v_url text;
  v_secret text;
begin
  begin
    select value into v_url from public.app_config where key = 'notify_webhook_url';
    select value into v_secret from public.app_config where key = 'notify_webhook_secret';
    if v_url is null or v_secret is null then return new; end if;
    for r in select u.id, u.email from public.admin_users a join public.users u on u.id = a.user_id where u.email is not null loop
      continue when (select count(*) from public.email_log l where l.user_id = r.id and l.kind = 'report' and l.sent_at > now() - interval '1 day') >= 20;
      insert into public.email_log (user_id, kind) values (r.id, 'report');
      perform net.http_post(
        url := v_url,
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', v_secret),
        body := jsonb_build_object('to', r.email, 'kind', 'report', 'target_type', new.target_type, 'reason', new.reason),
        timeout_milliseconds := 10000
      );
    end loop;
  exception when others then
    raise warning 'report notify failed: %', sqlerrm;
  end;
  return new;
end
$f$;
revoke all on function public.trg_report_notify() from public, anon, authenticated;
drop trigger if exists reports_notify on public.reports;
create trigger reports_notify after insert on public.reports for each row execute function public.trg_report_notify();
