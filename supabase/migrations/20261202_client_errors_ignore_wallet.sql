-- 画面エラーの受け口で、アプリと無関係なウォレットのエラーを捨てる（関数の中身だけの置き換え。権限は変わらない）
create or replace function public.report_client_error(
  p_message text,
  p_stack text default null,
  p_path text default null,
  p_user_agent text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $f$
declare
  v_message text := left(btrim(coalesce(p_message, '')), 500);
  -- 画面のパスは、クエリ・URLの個別のID(UUID)を除いて、保存する
  v_path text := left(regexp_replace(regexp_replace(coalesce(p_path, '/'), '\?.*$', ''), '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', ':id', 'g'), 200);
  v_fp text;
begin
  if v_message = '' then
    return false;
  end if;

  -- 閲覧者のブラウザ（仮想通貨ウォレットの機能）が出すエラー。画面側でも除くが、古い画面を持ったままの端末からも届くので、ここでも捨てる
  if v_message ~* 'window\.ethereum' then
    return false;
  end if;

  v_fp := md5(v_message || '|' || v_path);

  -- 荒らし・大量のエラー対策: 新しい種類のエラーは、1時間に50種類まで
  if not exists (select 1 from public.client_errors where fingerprint = v_fp)
     and (select count(*) from public.client_errors where first_seen > now() - interval '1 hour') >= 50 then
    return false;
  end if;

  insert into public.client_errors (fingerprint, path, message, stack, user_agent)
  values (v_fp, v_path, v_message, left(p_stack, 2000), left(p_user_agent, 200))
  on conflict (fingerprint) do update
    set count = public.client_errors.count + 1,
        last_seen = now(),
        status = case when public.client_errors.status = 'fixed' then 'new' else public.client_errors.status end;

  return true;
end
$f$;
