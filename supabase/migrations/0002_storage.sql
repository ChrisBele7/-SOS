-- ============================================
-- Τεχνίτης SOS — Storage buckets + policies (Section 5)
-- Run AFTER 0001_init.sql.
--
--   job-photos : PRIVATE  — path job-photos/{job_id}/{filename}
--                served ONLY via createSignedUrl() (never public URL)
--   avatars    : PUBLIC   — path avatars/{user_id}/{filename}
--
-- You can also create the buckets from the Supabase Dashboard
-- (Storage -> New bucket). The inserts below are idempotent and do the
-- same thing programmatically.
-- ============================================

insert into storage.buckets (id, name, public)
values ('job-photos', 'job-photos', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- ============================================
-- job-photos (private): upload/read restricted to the parties of the job
-- whose id is the first path segment.
-- ============================================
create policy "job_photos_upload_own_job" on storage.objects
  for insert with check (
    bucket_id = 'job-photos'
    and (storage.foldername(name))[1] in (
      select id::text from public.jobs
      where client_id = auth.uid() or technician_id = auth.uid()
    )
  );

create policy "job_photos_read_own_job" on storage.objects
  for select using (
    bucket_id = 'job-photos'
    and (storage.foldername(name))[1] in (
      select id::text from public.jobs
      where client_id = auth.uid() or technician_id = auth.uid()
    )
  );

-- ============================================
-- avatars (public): anyone can read; users upload only under their own uid.
-- ============================================
create policy "avatars_public_read" on storage.objects
  for select using (bucket_id = 'avatars');

create policy "avatars_upload_own" on storage.objects
  for insert with check (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text
  );
