-- Run only in an empty disposable PostgreSQL database as an administrator.
begin;
create role anon;
create role authenticated;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as
  $$ select current_setting('test.owner')::uuid $$;
grant usage on schema auth to authenticated;
insert into auth.users values ('00000000-0000-4000-8000-000000000001'), ('00000000-0000-4000-8000-000000000002');
\ir ../supabase/migrations/202612050001_workspace_records.sql
set local role authenticated;
set local test.owner = '00000000-0000-4000-8000-000000000001';
insert into public.workspace_records(kind,id,payload)
values ('task','10000000-0000-4000-8000-000000000000','{"title":"A","done":false}');
update public.workspace_records set payload='{"title":"A","done":true}' where revision=1;
do $$
begin
  update public.workspace_records set deleted=true where revision=1;
  if found then raise exception 'stale delete succeeded'; end if;
  if (select count(*) from public.workspace_records where revision=2 and not deleted) <> 1 then
    raise exception 'revision missing';
  end if;
end $$;
set local test.owner = '00000000-0000-4000-8000-000000000002';
do $$
begin
  if exists(select from public.workspace_records) then raise exception 'cross-owner read'; end if;
  update public.workspace_records set deleted=true;
  if found then raise exception 'cross-owner update'; end if;
end $$;
insert into public.workspace_records(kind,id,payload)
values ('task','10000000-0000-4000-8000-000000000000','{"title":"B","done":false}');
set local test.owner = '00000000-0000-4000-8000-000000000001';
update public.workspace_records set deleted=true where revision=2;
insert into public.workspace_records(kind,id,payload)
values ('task','10000000-0000-4000-8000-000000000000','{"title":"retry","done":false}')
on conflict(owner_id,kind,id) do nothing;
do $$
begin
  if (select count(*) from public.workspace_records) <> 1 or not exists
    (select from public.workspace_records where deleted and revision=3 and payload->>'title'='A')
  then raise exception 'retry overwrote tombstone'; end if;
end $$;
rollback;
