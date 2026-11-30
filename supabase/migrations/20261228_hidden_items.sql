-- 「この投稿を表示しない」。匿名の投稿は、投稿者を明かせないので、その1件だけを、本人の画面から隠す。
-- 見え方を変えるだけで、投稿そのものは消えない。本人の行だけを読み書きできる。

create table if not exists public.user_hidden_items (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  target_type text not null check (char_length(target_type) <= 40),
  target_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);
alter table public.user_hidden_items enable row level security;

create policy user_hidden_items_select_own on public.user_hidden_items
  for select to authenticated using (user_id = (select auth.uid()));
create policy user_hidden_items_insert_own on public.user_hidden_items
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy user_hidden_items_delete_own on public.user_hidden_items
  for delete to authenticated using (user_id = (select auth.uid()));

revoke all on table public.user_hidden_items from public, anon, authenticated;
grant select, delete on table public.user_hidden_items to authenticated;
grant insert (target_type, target_id) on table public.user_hidden_items to authenticated;
grant all on table public.user_hidden_items to service_role;
