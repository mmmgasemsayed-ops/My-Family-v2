-- My Family — foundation schema
-- Creates one household and its ten family-member records.

create extension if not exists pgcrypto;

create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.family_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  auth_user_id uuid unique references auth.users(id) on delete set null,
  display_name text not null,
  relation text not null,
  role text not null default 'member' check (role in ('admin', 'member')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, display_name)
);

create index if not exists family_members_household_idx
  on public.family_members(household_id);

create index if not exists family_members_auth_user_idx
  on public.family_members(auth_user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists family_members_set_updated_at on public.family_members;
create trigger family_members_set_updated_at
before update on public.family_members
for each row execute function public.set_updated_at();

-- SECURITY DEFINER avoids recursive RLS checks on family_members.
create or replace function public.is_household_member(target_household_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.family_members fm
    where fm.household_id = target_household_id
      and fm.auth_user_id = auth.uid()
      and fm.is_active = true
  );
$$;

create or replace function public.is_household_admin(target_household_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.family_members fm
    where fm.household_id = target_household_id
      and fm.auth_user_id = auth.uid()
      and fm.role = 'admin'
      and fm.is_active = true
  );
$$;

revoke all on function public.is_household_member(uuid) from public;
revoke all on function public.is_household_admin(uuid) from public;
grant execute on function public.is_household_member(uuid) to authenticated;
grant execute on function public.is_household_admin(uuid) to authenticated;

alter table public.households enable row level security;
alter table public.family_members enable row level security;

drop policy if exists households_select_for_members on public.households;
create policy households_select_for_members
on public.households
for select
to authenticated
using (public.is_household_member(id));

drop policy if exists households_admin_update on public.households;
create policy households_admin_update
on public.households
for update
to authenticated
using (public.is_household_admin(id))
with check (public.is_household_admin(id));

drop policy if exists family_members_select_same_household on public.family_members;
create policy family_members_select_same_household
on public.family_members
for select
to authenticated
using (public.is_household_member(household_id));

drop policy if exists family_members_admin_insert on public.family_members;
create policy family_members_admin_insert
on public.family_members
for insert
to authenticated
with check (public.is_household_admin(household_id));

drop policy if exists family_members_admin_update on public.family_members;
create policy family_members_admin_update
on public.family_members
for update
to authenticated
using (public.is_household_admin(household_id))
with check (public.is_household_admin(household_id));

drop policy if exists family_members_admin_delete on public.family_members;
create policy family_members_admin_delete
on public.family_members
for delete
to authenticated
using (public.is_household_admin(household_id));

insert into public.households (id, name)
values ('00000000-0000-4000-8000-000000000001', 'Gasem Family')
on conflict (id) do update set name = excluded.name;

insert into public.family_members
  (id, household_id, display_name, relation, role)
values
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000001', 'سعدية', 'الأم الكبرى', 'member'),
  ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000001', 'علية', 'والدة جاسم', 'member'),
  ('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000001', 'جاسم', 'الأب', 'admin'),
  ('00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000001', 'أم محمد', 'الأم', 'member'),
  ('00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-000000000001', 'إسلام', 'الأخت', 'member'),
  ('00000000-0000-4000-8000-000000000106', '00000000-0000-4000-8000-000000000001', 'محمد', 'الابن', 'member'),
  ('00000000-0000-4000-8000-000000000107', '00000000-0000-4000-8000-000000000001', 'مصطفى', 'الابن', 'member'),
  ('00000000-0000-4000-8000-000000000108', '00000000-0000-4000-8000-000000000001', 'منة', 'الابنة', 'member'),
  ('00000000-0000-4000-8000-000000000109', '00000000-0000-4000-8000-000000000001', 'مها', 'الابنة', 'member'),
  ('00000000-0000-4000-8000-000000000110', '00000000-0000-4000-8000-000000000001', 'مازن', 'الابن', 'member')
on conflict (household_id, display_name) do update
set relation = excluded.relation,
    role = excluded.role,
    is_active = true;

