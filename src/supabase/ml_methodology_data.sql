-- Data inputs for curriculum alignment and manually labeled CART training.
-- Run after schema.sql and registration_verification_analytics.sql.

create table if not exists public.curriculum_courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  program text not null,
  description text not null default '',
  competencies jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.curriculum_courses enable row level security;
drop policy if exists "read curriculum courses for authenticated" on public.curriculum_courses;
drop policy if exists "admin insert curriculum courses" on public.curriculum_courses;
drop policy if exists "admin update curriculum courses" on public.curriculum_courses;
drop policy if exists "admin delete curriculum courses" on public.curriculum_courses;
create policy "read curriculum courses for authenticated"
  on public.curriculum_courses for select
  using (auth.uid() is not null);
create policy "admin insert curriculum courses"
  on public.curriculum_courses for insert
  with check (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
create policy "admin update curriculum courses"
  on public.curriculum_courses for update
  using (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin')
  with check (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
create policy "admin delete curriculum courses"
  on public.curriculum_courses for delete
  using (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
grant select, insert, update, delete on public.curriculum_courses to authenticated;
revoke all on public.curriculum_courses from anon;

create table if not exists public.alumni_alignment_labels (
  user_id uuid primary key references auth.users(id) on delete cascade,
  label text not null check (label in ('Aligned', 'Partially Aligned', 'Not Aligned')),
  labeled_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  labeled_at timestamptz not null default timezone('utc', now())
);

alter table public.alumni_alignment_labels enable row level security;
drop policy if exists "admin read alumni alignment labels" on public.alumni_alignment_labels;
drop policy if exists "admin insert alumni alignment labels" on public.alumni_alignment_labels;
drop policy if exists "admin update alumni alignment labels" on public.alumni_alignment_labels;
drop policy if exists "admin delete alumni alignment labels" on public.alumni_alignment_labels;
create policy "admin read alumni alignment labels"
  on public.alumni_alignment_labels for select
  using (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
create policy "admin insert alumni alignment labels"
  on public.alumni_alignment_labels for insert
  with check (
    auth.jwt() -> 'app_metadata' ->> 'role' = 'admin'
    and labeled_by = auth.uid()
  );
create policy "admin update alumni alignment labels"
  on public.alumni_alignment_labels for update
  using (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin')
  with check (
    auth.jwt() -> 'app_metadata' ->> 'role' = 'admin'
    and labeled_by = auth.uid()
  );
create policy "admin delete alumni alignment labels"
  on public.alumni_alignment_labels for delete
  using (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
grant select, insert, update, delete on public.alumni_alignment_labels to authenticated;
revoke all on public.alumni_alignment_labels from anon;

create table if not exists public.employability_predictions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  analysis_run_id uuid references public.ai_analytics_runs(id) on delete set null,
  predicted_status text not null check (predicted_status in ('Employed', 'Unemployed')),
  employed_probability numeric(5, 4) not null check (employed_probability >= 0 and employed_probability <= 1),
  generated_at timestamptz not null default timezone('utc', now())
);

alter table public.employability_predictions enable row level security;
drop policy if exists "read own or admin employability predictions" on public.employability_predictions;
drop policy if exists "admin insert employability predictions" on public.employability_predictions;
drop policy if exists "admin update employability predictions" on public.employability_predictions;
drop policy if exists "admin delete employability predictions" on public.employability_predictions;
create policy "read own or admin employability predictions"
  on public.employability_predictions for select
  using (user_id = auth.uid() or auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
create policy "admin insert employability predictions"
  on public.employability_predictions for insert
  with check (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
create policy "admin update employability predictions"
  on public.employability_predictions for update
  using (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin')
  with check (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
create policy "admin delete employability predictions"
  on public.employability_predictions for delete
  using (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
grant select, insert, update, delete on public.employability_predictions to authenticated;
revoke all on public.employability_predictions from anon;
