-- でぐちのOT相談室（/ot-soudan）の閲覧とLINEボタンのクリックを、自分たちで数える（Vercelのトークンを使わない）。
-- 個人を特定する情報は入れない。sid は、ブラウザのタブごとの使い捨ての印（閉じると消える）。
-- 書き込みは ot_soudan_log（誰でも）、読み取りは ot_soudan_stats（鍵が合うときだけ）。表そのものは、誰も直接読み書きできない。
-- ※ 鍵の sha256 は、app_config の ot_soudan_stats_key_sha256 に、本番で別途入れる（このファイルには含めない）

create table if not exists public.ot_soudan_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('view', 'click')),
  from_src text not null default 'direct' check (from_src ~ '^[a-z0-9-]{1,30}$'),
  place text check (place in ('hero', 'bottom')),
  referrer text not null default '' check (length(referrer) <= 100),
  device text not null default 'other' check (device in ('mobile', 'tablet', 'desktop', 'other')),
  sid text not null check (length(sid) between 8 and 40)
);
create index if not exists ot_soudan_events_created_idx on public.ot_soudan_events (created_at);
alter table public.ot_soudan_events enable row level security;
revoke all on table public.ot_soudan_events from public, anon, authenticated;
grant all on table public.ot_soudan_events to service_role;

create or replace function public.ot_soudan_log(p_kind text, p_from text, p_place text, p_referrer text, p_device text, p_sid text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_kind is null or p_kind not in ('view', 'click') then return; end if;
  if p_sid is null or length(p_sid) not between 8 and 40 then return; end if;
  insert into public.ot_soudan_events (kind, from_src, place, referrer, device, sid)
  values (
    p_kind,
    case when p_from ~ '^[a-z0-9-]{1,30}$' then p_from else 'other' end,
    case when p_place in ('hero', 'bottom') then p_place else null end,
    left(coalesce(p_referrer, ''), 100),
    case when p_device in ('mobile', 'tablet', 'desktop') then p_device else 'other' end,
    p_sid
  );
end;
$$;
revoke all on function public.ot_soudan_log(text, text, text, text, text, text) from public;
grant execute on function public.ot_soudan_log(text, text, text, text, text, text) to anon, authenticated;

create or replace function public.ot_soudan_stats(p_key text, p_days integer default 30)
returns jsonb
language plpgsql
security definer
set search_path = ''
stable
as $$
declare
  v_hash text;
  v_days integer := least(greatest(coalesce(p_days, 30), 1), 365);
  v_since timestamptz;
  r jsonb;
begin
  select value into v_hash from public.app_config where key = 'ot_soudan_stats_key_sha256';
  if v_hash is null or p_key is null or encode(sha256(convert_to(p_key, 'utf8')), 'hex') <> v_hash then
    return null;
  end if;
  -- 日付は、日本時間
  v_since := ((now() at time zone 'Asia/Tokyo')::date - (v_days - 1))::timestamp at time zone 'Asia/Tokyo';

  with e as (select * from public.ot_soudan_events where created_at >= v_since),
  d as (select generate_series((v_since at time zone 'Asia/Tokyo')::date, (now() at time zone 'Asia/Tokyo')::date, interval '1 day')::date as day)
  select jsonb_build_object(
    'views', (select count(*) from e where kind = 'view'),
    'visitors', (select count(distinct sid) from e where kind = 'view'),
    'clicks', (select count(*) from e where kind = 'click'),
    'clickers', (select count(distinct sid) from e where kind = 'click'),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object(
        'date', to_char(d.day, 'YYYY-MM-DD'),
        'views', (select count(*) from e where kind = 'view' and (created_at at time zone 'Asia/Tokyo')::date = d.day),
        'clicks', (select count(*) from e where kind = 'click' and (created_at at time zone 'Asia/Tokyo')::date = d.day)
      ) order by d.day), '[]'::jsonb) from d),
    'places', (select coalesce(jsonb_agg(jsonb_build_object('name', place, 'value', n) order by n desc), '[]'::jsonb)
      from (select place, count(*) as n from e where kind = 'click' and place is not null group by place) t),
    'sources', (select coalesce(jsonb_agg(jsonb_build_object('from', from_src, 'views', v, 'clicks', c) order by v + c desc), '[]'::jsonb)
      from (select from_src, count(*) filter (where kind = 'view') as v, count(*) filter (where kind = 'click') as c from e group by from_src) t),
    'referrers', (select coalesce(jsonb_agg(jsonb_build_object('name', referrer, 'value', n) order by n desc), '[]'::jsonb)
      from (select referrer, count(*) as n from e where kind = 'view' group by referrer) t),
    'devices', (select coalesce(jsonb_agg(jsonb_build_object('name', device, 'value', n) order by n desc), '[]'::jsonb)
      from (select device, count(*) as n from e where kind = 'view' group by device) t),
    'hours', (select jsonb_agg(coalesce(x.n, 0) order by h.h)
      from generate_series(0, 23) as h(h)
      left join (select extract(hour from created_at at time zone 'Asia/Tokyo')::int as hh, count(*) as n
                 from public.ot_soudan_events where kind = 'view' and created_at >= now() - interval '7 days' group by 1) x on x.hh = h.h)
  ) into r;
  return r;
end;
$$;
revoke all on function public.ot_soudan_stats(text, integer) from public;
grant execute on function public.ot_soudan_stats(text, integer) to anon, authenticated;
