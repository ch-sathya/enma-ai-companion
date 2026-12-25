-- Preserve local UUIDs so repeated imports can target the same record.
create table public.workspace_records (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('task', 'conversation')),
  id uuid not null,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  revision bigint not null default 1,
  deleted boolean not null default false,
  primary key (owner_id, kind, id)
);

alter table public.workspace_records enable row level security;
revoke all on public.workspace_records from public, anon, authenticated;
grant select on public.workspace_records to authenticated;
grant insert (kind, id, payload) on public.workspace_records to authenticated;
grant update (payload, deleted) on public.workspace_records to authenticated;

create policy workspace_owner on public.workspace_records
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- Clients filter updates by the revision last read. Zero matching rows
-- signals a conflict. Tombstones let another device observe deletions.
create function public.advance_workspace_revision()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  return new;
end;
$$;

create trigger workspace_revision before update on public.workspace_records
for each row execute function public.advance_workspace_revision();
