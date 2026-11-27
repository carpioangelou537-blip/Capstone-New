-- Additive migration for registration ID, private verification uploads,
-- and persisted administrator analytics runs. Run after schema.sql.

alter table public.alumni
  add column if not exists school_id text not null default '';

create table if not exists public.verification_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_type text not null,
  file_name text not null,
  storage_path text not null unique,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.verification_documents enable row level security;
drop policy if exists "read own or admin verification documents" on public.verification_documents;
drop policy if exists "insert own verification documents" on public.verification_documents;
drop policy if exists "delete own verification documents" on public.verification_documents;
create policy "read own or admin verification documents"
  on public.verification_documents for select
  using (user_id = auth.uid() or auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
create policy "insert own verification documents"
  on public.verification_documents for insert
  with check (user_id = auth.uid());
create policy "delete own verification documents"
  on public.verification_documents for delete
  using (user_id = auth.uid() or auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
grant select, insert, delete on public.verification_documents to authenticated;
revoke all on public.verification_documents from anon;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'verification-documents',
  'verification-documents',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "read own or admin verification storage" on storage.objects;
drop policy if exists "upload own verification storage" on storage.objects;
drop policy if exists "delete own or admin verification storage" on storage.objects;
create policy "read own or admin verification storage"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'verification-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or auth.jwt() -> 'app_metadata' ->> 'role' = 'admin'
    )
  );
create policy "upload own verification storage"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'verification-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "delete own or admin verification storage"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'verification-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or auth.jwt() -> 'app_metadata' ->> 'role' = 'admin'
    )
  );

create table if not exists public.ai_analytics_runs (
  id uuid primary key default gen_random_uuid(),
  analysis_mode text not null,
  sample_count integer not null default 0 check (sample_count >= 0),
  source_counts jsonb not null default '{}'::jsonb,
  analysis_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.ai_analytics_runs enable row level security;
drop policy if exists "admin read AI analytics runs" on public.ai_analytics_runs;
drop policy if exists "admin insert AI analytics runs" on public.ai_analytics_runs;
create policy "admin read AI analytics runs"
  on public.ai_analytics_runs for select
  using (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
create policy "admin insert AI analytics runs"
  on public.ai_analytics_runs for insert
  with check (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
grant select, insert on public.ai_analytics_runs to authenticated;
revoke all on public.ai_analytics_runs from anon;
create index if not exists ai_analytics_runs_created_at_idx
  on public.ai_analytics_runs (created_at desc);
