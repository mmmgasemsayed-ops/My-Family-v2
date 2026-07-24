-- My Family — education module
-- Run after 001_family_foundation.sql.

create table if not exists public.student_profiles (
  id uuid primary key default gen_random_uuid(),
  family_member_id uuid not null unique references public.family_members(id) on delete cascade,
  education_system text not null default 'egypt',
  level_name text not null,
  institution_name text not null,
  status_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  student_profile_id uuid not null references public.student_profiles(id) on delete cascade,
  name text not null,
  current_score numeric,
  focus_note text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (student_profile_id, name)
);

create table if not exists public.study_sources (
  id uuid primary key default gen_random_uuid(),
  student_profile_id uuid not null references public.student_profiles(id) on delete cascade,
  title text not null,
  description text,
  url text not null,
  is_official boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (student_profile_id, url)
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  student_profile_id uuid not null references public.student_profiles(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  assignment_type text not null check (assignment_type in ('homework', 'test')),
  title text not null,
  instructions text,
  due_at timestamptz,
  max_score numeric not null check (max_score > 0),
  status text not null default 'assigned'
    check (status in ('draft', 'assigned', 'submitted', 'graded')),
  created_by uuid not null references public.family_members(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null unique references public.assignments(id) on delete cascade,
  submitted_by uuid not null references public.family_members(id),
  answer_text text,
  camera_photo_path text,
  submitted_at timestamptz not null default now(),
  score numeric,
  feedback text,
  graded_by uuid references public.family_members(id),
  graded_at timestamptz,
  result_published boolean not null default false,
  published_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists student_profiles_member_idx on public.student_profiles(family_member_id);
create index if not exists subjects_student_idx on public.subjects(student_profile_id);
create index if not exists sources_student_idx on public.study_sources(student_profile_id);
create index if not exists assignments_student_idx on public.assignments(student_profile_id);
create index if not exists assignments_household_idx on public.assignments(household_id);

drop trigger if exists student_profiles_set_updated_at on public.student_profiles;
create trigger student_profiles_set_updated_at
before update on public.student_profiles
for each row execute function public.set_updated_at();

drop trigger if exists assignments_set_updated_at on public.assignments;
create trigger assignments_set_updated_at
before update on public.assignments
for each row execute function public.set_updated_at();

drop trigger if exists assignment_submissions_set_updated_at on public.assignment_submissions;
create trigger assignment_submissions_set_updated_at
before update on public.assignment_submissions
for each row execute function public.set_updated_at();

create or replace function public.student_household(target_student_profile_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select fm.household_id
  from public.student_profiles sp
  join public.family_members fm on fm.id = sp.family_member_id
  where sp.id = target_student_profile_id;
$$;

create or replace function public.is_own_student_profile(target_student_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.student_profiles sp
    join public.family_members fm on fm.id = sp.family_member_id
    where sp.id = target_student_profile_id
      and fm.auth_user_id = auth.uid()
      and fm.is_active = true
  );
$$;

grant execute on function public.student_household(uuid) to authenticated;
grant execute on function public.is_own_student_profile(uuid) to authenticated;

alter table public.student_profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.study_sources enable row level security;
alter table public.assignments enable row level security;
alter table public.assignment_submissions enable row level security;

drop policy if exists student_profiles_read on public.student_profiles;
create policy student_profiles_read on public.student_profiles
for select to authenticated
using (
  public.is_household_member(
    (select fm.household_id from public.family_members fm where fm.id = family_member_id)
  )
);

drop policy if exists student_profiles_admin_write on public.student_profiles;
create policy student_profiles_admin_write on public.student_profiles
for all to authenticated
using (
  public.is_household_admin(
    (select fm.household_id from public.family_members fm where fm.id = family_member_id)
  )
)
with check (
  public.is_household_admin(
    (select fm.household_id from public.family_members fm where fm.id = family_member_id)
  )
);

drop policy if exists subjects_read on public.subjects;
create policy subjects_read on public.subjects
for select to authenticated
using (public.is_household_member(public.student_household(student_profile_id)));

drop policy if exists subjects_admin_write on public.subjects;
create policy subjects_admin_write on public.subjects
for all to authenticated
using (public.is_household_admin(public.student_household(student_profile_id)))
with check (public.is_household_admin(public.student_household(student_profile_id)));

drop policy if exists study_sources_read on public.study_sources;
create policy study_sources_read on public.study_sources
for select to authenticated
using (public.is_household_member(public.student_household(student_profile_id)));

drop policy if exists study_sources_admin_write on public.study_sources;
create policy study_sources_admin_write on public.study_sources
for all to authenticated
using (public.is_household_admin(public.student_household(student_profile_id)))
with check (public.is_household_admin(public.student_household(student_profile_id)));

drop policy if exists assignments_read on public.assignments;
create policy assignments_read on public.assignments
for select to authenticated
using (
  public.is_household_admin(household_id)
  or public.is_own_student_profile(student_profile_id)
);

drop policy if exists assignments_admin_write on public.assignments;
create policy assignments_admin_write on public.assignments
for all to authenticated
using (public.is_household_admin(household_id))
with check (public.is_household_admin(household_id));

drop policy if exists submissions_read on public.assignment_submissions;
create policy submissions_read on public.assignment_submissions
for select to authenticated
using (
  exists (
    select 1 from public.assignments a
    where a.id = assignment_id
      and (
        public.is_household_admin(a.household_id)
        or public.is_own_student_profile(a.student_profile_id)
      )
  )
);

drop policy if exists submissions_student_insert on public.assignment_submissions;
create policy submissions_student_insert on public.assignment_submissions
for insert to authenticated
with check (
  exists (
    select 1 from public.assignments a
    where a.id = assignment_id
      and public.is_own_student_profile(a.student_profile_id)
  )
);

drop policy if exists submissions_student_update on public.assignment_submissions;
create policy submissions_student_update on public.assignment_submissions
for update to authenticated
using (
  exists (
    select 1 from public.assignments a
    where a.id = assignment_id
      and public.is_own_student_profile(a.student_profile_id)
      and result_published = false
  )
)
with check (
  exists (
    select 1 from public.assignments a
    where a.id = assignment_id
      and public.is_own_student_profile(a.student_profile_id)
  )
);

drop policy if exists submissions_admin_update on public.assignment_submissions;
create policy submissions_admin_update on public.assignment_submissions
for update to authenticated
using (
  exists (
    select 1 from public.assignments a
    where a.id = assignment_id and public.is_household_admin(a.household_id)
  )
)
with check (
  exists (
    select 1 from public.assignments a
    where a.id = assignment_id and public.is_household_admin(a.household_id)
  )
);

insert into public.student_profiles (family_member_id, education_system, level_name, institution_name, status_note)
values
  ('00000000-0000-4000-8000-000000000106', 'egypt', 'الفرقة الأولى – طب الأسنان', 'جامعة أسيوط الأهلية', 'لديه 4 مواد قيد الاستكمال خلال العام القادم'),
  ('00000000-0000-4000-8000-000000000107', 'egypt', 'الثالث الثانوي', 'النظام المصري حاليًا', 'الانتقال إلى السعودية قيد التأكيد – متابعة القدرات مفعّلة'),
  ('00000000-0000-4000-8000-000000000108', 'egypt', 'الثالث الإعدادي', 'تندة الإعدادية بنات', null),
  ('00000000-0000-4000-8000-000000000109', 'egypt', 'الخامس الابتدائي', 'تندة الابتدائية', null),
  ('00000000-0000-4000-8000-000000000110', 'egypt', 'الثالث الابتدائي', 'تندة الابتدائية', null)
on conflict (family_member_id) do update
set education_system = excluded.education_system,
    level_name = excluded.level_name,
    institution_name = excluded.institution_name,
    status_note = excluded.status_note;

with s as (
  select sp.id, fm.display_name
  from public.student_profiles sp
  join public.family_members fm on fm.id = sp.family_member_id
)
insert into public.subjects (student_profile_id, name, current_score, focus_note, sort_order)
select s.id, v.name, v.score, v.focus, v.order_no
from s
join (values
  ('محمد', 'الفيزياء وتطبيقاتها في طب الأسنان', 33::numeric, 'خطة تأسيس وحل مسائل', 1),
  ('محمد', 'أساسيات علم الكيمياء', 38::numeric, 'مراجعة الأساسيات والتطبيق', 2),
  ('محمد', 'هستولوجيا عامة', 69::numeric, 'تثبيت المعلومات والصور المجهرية', 3),
  ('محمد', 'فسيولوجيا عامة', 50::numeric, 'فهم الأجهزة وحل أسئلة دورية', 4),
  ('مصطفى', 'اللغة العربية', null::numeric, null, 1),
  ('مصطفى', 'اللغة الإنجليزية', null::numeric, null, 2),
  ('مصطفى', 'القدرات – كمي', null::numeric, 'اختبار تحديد مستوى ثم خطة أسبوعية', 3),
  ('مصطفى', 'القدرات – لفظي', null::numeric, 'تدريب يومي واختبارات محاكية', 4),
  ('منة', 'اللغة العربية', null::numeric, null, 1),
  ('منة', 'اللغة الإنجليزية', null::numeric, null, 2),
  ('منة', 'الرياضيات', null::numeric, null, 3),
  ('منة', 'العلوم', null::numeric, null, 4),
  ('منة', 'الدراسات الاجتماعية', null::numeric, null, 5),
  ('مها', 'اللغة العربية', null::numeric, null, 1),
  ('مها', 'اللغة الإنجليزية', null::numeric, null, 2),
  ('مها', 'الرياضيات', null::numeric, null, 3),
  ('مها', 'العلوم', null::numeric, null, 4),
  ('مها', 'الدراسات الاجتماعية', null::numeric, null, 5),
  ('مازن', 'اللغة العربية', null::numeric, null, 1),
  ('مازن', 'اللغة الإنجليزية', null::numeric, null, 2),
  ('مازن', 'الرياضيات', null::numeric, null, 3),
  ('مازن', 'متعدد التخصصات', null::numeric, null, 4)
) as v(student_name, name, score, focus, order_no)
on s.display_name = v.student_name
on conflict (student_profile_id, name) do update
set current_score = excluded.current_score,
    focus_note = excluded.focus_note,
    sort_order = excluded.sort_order;
