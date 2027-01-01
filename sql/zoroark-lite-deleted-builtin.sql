create table public.zoroark_lite_deleted_builtin (id text primary key check(id ~ '^(e(0[1-9]|1[0-2])|[mh](0[1-9]|1[0-5]))$'), deleted_at timestamptz not null default now(), deleted_by uuid not null default auth.uid());
alter table public.zoroark_lite_deleted_builtin enable row level security;
revoke all on public.zoroark_lite_deleted_builtin from public,anon,authenticated;
grant select(id),insert(id) on public.zoroark_lite_deleted_builtin to authenticated;
create policy lite_read on public.zoroark_lite_deleted_builtin for select to authenticated using (exists(select 1 from public.profiles where id=(select auth.uid()) and role in ('ca','admin')));
create policy lite_delete on public.zoroark_lite_deleted_builtin for insert to authenticated with check (deleted_by=(select auth.uid()) and public.zoroark_topic_is_admin());