-- My Family active sections: worship, expenses, tasks, news and family tree support

alter table public.family_members alter column id set default gen_random_uuid();

create table if not exists public.family_news (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  title text not null,
  active boolean not null default true,
  created_by uuid references public.family_members(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.worship_prayers (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  family_member_id uuid not null references public.family_members(id) on delete cascade,
  prayer_date date not null default current_date,
  prayer_name text not null check (prayer_name in ('الفجر','الظهر','العصر','المغرب','العشاء')),
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (family_member_id, prayer_date, prayer_name)
);

create table if not exists public.quran_tracking (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  family_member_id uuid not null references public.family_members(id) on delete cascade,
  entry_text text not null,
  entry_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.family_expenses (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  created_by uuid not null references public.family_members(id) on delete cascade,
  title text not null,
  amount numeric not null check (amount >= 0),
  expense_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.family_tasks (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  created_by uuid not null references public.family_members(id) on delete cascade,
  assigned_to uuid references public.family_members(id) on delete set null,
  title text not null,
  completed boolean not null default false,
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists family_news_household_idx on public.family_news(household_id, created_at desc);
create index if not exists worship_prayers_member_date_idx on public.worship_prayers(family_member_id, prayer_date);
create index if not exists quran_tracking_member_date_idx on public.quran_tracking(family_member_id, entry_date desc);
create index if not exists family_expenses_household_date_idx on public.family_expenses(household_id, expense_date desc);
create index if not exists family_tasks_household_idx on public.family_tasks(household_id, completed, created_at desc);

alter table public.family_news enable row level security;
alter table public.worship_prayers enable row level security;
alter table public.quran_tracking enable row level security;
alter table public.family_expenses enable row level security;
alter table public.family_tasks enable row level security;

-- NEWS
drop policy if exists family_news_read on public.family_news;
create policy family_news_read on public.family_news for select to authenticated
using (public.is_family_member(household_id));
drop policy if exists family_news_admin_write on public.family_news;
create policy family_news_admin_write on public.family_news for all to authenticated
using (public.is_family_admin(household_id))
with check (public.is_family_admin(household_id));

-- PRAYERS: each member manages their own rows, admin may read all household rows
drop policy if exists worship_prayers_read on public.worship_prayers;
create policy worship_prayers_read on public.worship_prayers for select to authenticated
using (
  public.is_family_admin(household_id)
  or exists (
    select 1 from public.family_members fm
    where fm.id = family_member_id and fm.auth_user_id = auth.uid() and fm.active = true
  )
);
drop policy if exists worship_prayers_own_insert on public.worship_prayers;
create policy worship_prayers_own_insert on public.worship_prayers for insert to authenticated
with check (
  exists (
    select 1 from public.family_members fm
    where fm.id = family_member_id and fm.auth_user_id = auth.uid() and fm.active = true
      and fm.household_id = household_id
  )
);
drop policy if exists worship_prayers_own_update on public.worship_prayers;
create policy worship_prayers_own_update on public.worship_prayers for update to authenticated
using (
  exists (select 1 from public.family_members fm where fm.id = family_member_id and fm.auth_user_id = auth.uid() and fm.active = true)
)
with check (
  exists (select 1 from public.family_members fm where fm.id = family_member_id and fm.auth_user_id = auth.uid() and fm.active = true and fm.household_id = household_id)
);

-- QURAN: each member manages own entries, admin may read all
drop policy if exists quran_tracking_read on public.quran_tracking;
create policy quran_tracking_read on public.quran_tracking for select to authenticated
using (
  public.is_family_admin(household_id)
  or exists (select 1 from public.family_members fm where fm.id = family_member_id and fm.auth_user_id = auth.uid() and fm.active = true)
);
drop policy if exists quran_tracking_own_insert on public.quran_tracking;
create policy quran_tracking_own_insert on public.quran_tracking for insert to authenticated
with check (
  exists (select 1 from public.family_members fm where fm.id = family_member_id and fm.auth_user_id = auth.uid() and fm.active = true and fm.household_id = household_id)
);
drop policy if exists quran_tracking_own_delete on public.quran_tracking;
create policy quran_tracking_own_delete on public.quran_tracking for delete to authenticated
using (
  public.is_family_admin(household_id)
  or exists (select 1 from public.family_members fm where fm.id = family_member_id and fm.auth_user_id = auth.uid() and fm.active = true)
);

-- EXPENSES: family reads, members add, creator/admin deletes
drop policy if exists family_expenses_read on public.family_expenses;
create policy family_expenses_read on public.family_expenses for select to authenticated
using (public.is_family_member(household_id));
drop policy if exists family_expenses_insert on public.family_expenses;
create policy family_expenses_insert on public.family_expenses for insert to authenticated
with check (
  exists (select 1 from public.family_members fm where fm.id = created_by and fm.auth_user_id = auth.uid() and fm.active = true and fm.household_id = household_id)
);
drop policy if exists family_expenses_delete on public.family_expenses;
create policy family_expenses_delete on public.family_expenses for delete to authenticated
using (
  public.is_family_admin(household_id)
  or exists (select 1 from public.family_members fm where fm.id = created_by and fm.auth_user_id = auth.uid() and fm.active = true)
);

-- TASKS: family reads/adds; creator, assignee or admin updates; creator/admin deletes
drop policy if exists family_tasks_read on public.family_tasks;
create policy family_tasks_read on public.family_tasks for select to authenticated
using (public.is_family_member(household_id));
drop policy if exists family_tasks_insert on public.family_tasks;
create policy family_tasks_insert on public.family_tasks for insert to authenticated
with check (
  exists (select 1 from public.family_members fm where fm.id = created_by and fm.auth_user_id = auth.uid() and fm.active = true and fm.household_id = household_id)
);
drop policy if exists family_tasks_update on public.family_tasks;
create policy family_tasks_update on public.family_tasks for update to authenticated
using (
  public.is_family_admin(household_id)
  or exists (select 1 from public.family_members fm where fm.auth_user_id = auth.uid() and fm.active = true and (fm.id = created_by or fm.id = assigned_to))
)
with check (public.is_family_member(household_id));
drop policy if exists family_tasks_delete on public.family_tasks;
create policy family_tasks_delete on public.family_tasks for delete to authenticated
using (
  public.is_family_admin(household_id)
  or exists (select 1 from public.family_members fm where fm.id = created_by and fm.auth_user_id = auth.uid() and fm.active = true)
);

insert into public.family_news (household_id, title)
select id, 'مرحبًا بكم في تطبيق My Family'
from public.households h
where not exists (select 1 from public.family_news n where n.household_id = h.id);
