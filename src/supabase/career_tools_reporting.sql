-- Additive job-posting fields for the admin career-management workflow.
alter table public.jobs
  add column if not exists employment_type text not null default 'Not specified',
  add column if not exists is_active boolean not null default true;

update public.jobs
set employment_type = 'Not specified'
where employment_type is null or trim(employment_type) = '';

update public.jobs
set is_active = true
where is_active is null;

alter table public.jobs
  alter column employment_type set default 'Not specified',
  alter column employment_type set not null,
  alter column is_active set default true,
  alter column is_active set not null;

create index if not exists jobs_active_created_at_idx
  on public.jobs (is_active, created_at desc);

-- Keep public job reads, but ensure only admin-role accounts can mutate postings.
drop policy if exists "anon select jobs" on public.jobs;
drop policy if exists "anon insert jobs" on public.jobs;
drop policy if exists "anon update jobs" on public.jobs;
drop policy if exists "anon delete jobs" on public.jobs;
drop policy if exists "read jobs" on public.jobs;
drop policy if exists "signed in insert jobs" on public.jobs;
drop policy if exists "signed in update jobs" on public.jobs;
drop policy if exists "signed in delete jobs" on public.jobs;
drop policy if exists "admin insert jobs" on public.jobs;
drop policy if exists "admin update jobs" on public.jobs;
drop policy if exists "admin delete jobs" on public.jobs;

create policy "read jobs" on public.jobs for select
  using (is_active or (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin'));
create policy "admin insert jobs" on public.jobs for insert
  with check (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
create policy "admin update jobs" on public.jobs for update
  using (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin')
  with check (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
create policy "admin delete jobs" on public.jobs for delete
  using (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
