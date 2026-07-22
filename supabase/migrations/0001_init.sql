-- ============================================
-- Τεχνίτης SOS — Core schema, RPCs, triggers, RLS
-- Run as a single migration (Supabase SQL Editor or `supabase db push`).
-- This file reproduces Section 4 of the spec verbatim.
-- ============================================

-- ============================================
-- EXTENSIONS
-- ============================================
create extension if not exists "postgis";
create extension if not exists "pgcrypto";

-- ============================================
-- UTILITY: updated_at trigger function
-- ============================================
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================
-- PROFILES
-- ============================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text check (role in ('client','technician')), -- NULL until user picks a role
  full_name text,
  phone text,
  avatar_url text,
  created_at timestamptz default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================
-- TECHNICIAN DETAILS
-- ============================================
create table public.technician_details (
  id uuid primary key references public.profiles(id) on delete cascade,
  trade_categories text[] not null default '{}',
  service_area_lat double precision,
  service_area_lng double precision,
  -- service_area_point is derived automatically; the app must never write to it directly
  service_area_point geography(Point,4326)
    generated always as (
      case when service_area_lat is not null and service_area_lng is not null
      then ST_SetSRID(ST_MakePoint(service_area_lng, service_area_lat),4326)::geography
      else null end
    ) stored,
  service_radius_km integer default 10,
  hourly_rate numeric(10,2),
  availability boolean default false,
  penalty_count integer default 0,
  ratings_avg float default 0,
  completed_jobs int default 0,
  created_at timestamptz default now()
);

create index technician_details_service_area_idx
  on public.technician_details using gist (service_area_point);

-- ============================================
-- JOBS
-- ============================================
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id),
  technician_id uuid references public.profiles(id),
  category text not null,
  description text,
  photo_url text,           -- storage path within 'job-photos', not a public URL
  location_lat double precision not null,
  location_lng double precision not null,
  -- location_point is derived automatically; the app must never write to it directly,
  -- and Postgres will reject any attempt to (it's a generated column)
  location_point geography(Point,4326)
    generated always as (
      ST_SetSRID(ST_MakePoint(location_lng, location_lat),4326)::geography
    ) stored,
  address text,
  status text not null default 'pending'
    check (status in ('pending','assigned','en_route','in_progress','completed','cancelled')),
  assigned_at timestamptz,             -- start of the 45s client veto window
  declined_by uuid[] not null default '{}', -- technicians excluded from re-broadcast
  completion_notes text,
  completion_photo_url text,
  is_paid boolean default false,       -- MVP "mark as paid" toggle, no real payment gateway
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index jobs_location_idx on public.jobs using gist (location_point);
create index jobs_status_category_idx on public.jobs (status, category);

create trigger jobs_set_updated_at
  before update on public.jobs
  for each row execute function public.set_updated_at();

-- Auto-manage technician availability across the job lifecycle
create or replace function public.handle_job_status_change()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.status = 'assigned' and old.status = 'pending' then
    update public.technician_details set availability = false where id = new.technician_id;
  elsif new.status in ('completed','cancelled') and old.technician_id is not null then
    update public.technician_details set availability = true where id = old.technician_id;
    if new.status = 'completed' then
      update public.technician_details
      set completed_jobs = completed_jobs + 1
      where id = old.technician_id;
    end if;
  end if;
  return new;
end;
$$;

create trigger jobs_status_change_trigger
  after update of status on public.jobs
  for each row execute function public.handle_job_status_change();

-- ============================================
-- JOB UPDATES (status timeline / audit trail)
-- ============================================
create table public.job_updates (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  status text not null,
  note text,
  updated_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

-- ============================================
-- JOB RELEASES (penalty audit log)
-- ============================================
create table public.job_releases (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  technician_id uuid not null references public.profiles(id),
  reason text not null,
  released_at timestamptz default now()
);

-- ============================================
-- REVIEWS
-- ============================================
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null unique references public.jobs(id),
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz default now()
);

-- ============================================
-- RPC: accept_job — atomic first-accept-wins
-- ============================================
create or replace function public.accept_job(p_job_id uuid)
returns public.jobs
language plpgsql
security definer set search_path = public
as $$
declare
  v_job public.jobs;
begin
  update public.jobs
  set status = 'assigned',
      technician_id = auth.uid(),
      assigned_at = now()
  where id = p_job_id
    and status = 'pending'
    and not (auth.uid() = any(declined_by))
  returning * into v_job;

  if v_job.id is null then
    raise exception 'Job is no longer available';
  end if;

  insert into public.job_updates (job_id, status, updated_by)
  values (p_job_id, 'assigned', auth.uid());

  return v_job;
end;
$$;

-- ============================================
-- RPC: decline_job — technician removes themselves from a pending job's feed
-- ============================================
create or replace function public.decline_job(p_job_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  update public.jobs
  set declined_by = array_append(declined_by, auth.uid())
  where id = p_job_id
    and status = 'pending'
    and not (auth.uid() = any(declined_by));
end;
$$;

-- ============================================
-- RPC: veto_job — client cancels within the 45s window
-- ============================================
create or replace function public.veto_job(p_job_id uuid)
returns public.jobs
language plpgsql
security definer set search_path = public
as $$
declare
  v_job public.jobs;
begin
  update public.jobs
  set status = 'pending',
      declined_by = array_append(declined_by, technician_id),
      technician_id = null,
      assigned_at = null
  where id = p_job_id
    and client_id = auth.uid()
    and status = 'assigned'
    and assigned_at > now() - interval '45 seconds'
  returning * into v_job;

  if v_job.id is null then
    raise exception 'Veto window has expired or job cannot be vetoed';
  end if;

  return v_job;
end;
$$;

-- ============================================
-- RPC: release_job — technician backs out post-veto-window (penalized)
-- ============================================
create or replace function public.release_job(p_job_id uuid, p_reason text)
returns public.jobs
language plpgsql
security definer set search_path = public
as $$
declare
  v_job public.jobs;
begin
  update public.jobs
  set status = 'pending',
      declined_by = array_append(declined_by, technician_id),
      technician_id = null,
      assigned_at = null
  where id = p_job_id
    and technician_id = auth.uid()
    and status in ('assigned','en_route','in_progress')
  returning * into v_job;

  if v_job.id is null then
    raise exception 'Job cannot be released';
  end if;

  insert into public.job_releases (job_id, technician_id, reason)
  values (p_job_id, auth.uid(), p_reason);

  update public.technician_details
  set penalty_count = penalty_count + 1,
      availability = true
  where id = auth.uid();

  insert into public.job_updates (job_id, status, note, updated_by)
  values (p_job_id, 'released', p_reason, auth.uid());

  return v_job;
end;
$$;

-- ============================================
-- ROW LEVEL SECURITY
-- NOTE: the UPDATE policies below intentionally do NOT allow a technician to
-- move a job from 'pending' to 'assigned', or allow reassignment of
-- technician_id / declined_by. That is by design: accept_job, decline_job,
-- veto_job, and release_job (above) are the only supported way to perform
-- those transitions. If a direct client-side update is rejected here, the
-- correct response is to call the matching RPC — NOT to widen this policy.
-- ============================================
alter table public.profiles enable row level security;
alter table public.technician_details enable row level security;
alter table public.jobs enable row level security;
alter table public.job_updates enable row level security;
alter table public.job_releases enable row level security;
alter table public.reviews enable row level security;

-- PROFILES
create policy "profiles_select_all" on public.profiles
  for select using (true);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- TECHNICIAN_DETAILS
create policy "technician_details_select_all" on public.technician_details
  for select using (true);
create policy "technician_details_insert_own" on public.technician_details
  for insert with check (auth.uid() = id);
create policy "technician_details_update_own" on public.technician_details
  for update using (auth.uid() = id);

-- JOBS
create policy "jobs_insert_own" on public.jobs
  for insert with check (auth.uid() = client_id);

create policy "jobs_select" on public.jobs
  for select using (
    auth.uid() = client_id
    or auth.uid() = technician_id
    or (
      status = 'pending'
      and not (auth.uid() = any(declined_by))
      and exists (
        select 1 from public.technician_details td
        where td.id = auth.uid()
          and td.availability = true
          and category = any(td.trade_categories)
          and td.service_area_point is not null
          and ST_DWithin(location_point, td.service_area_point, td.service_radius_km * 1000)
      )
    )
  );

create policy "jobs_update_client_cancel" on public.jobs
  for update using (auth.uid() = client_id and status = 'pending')
  with check (status = 'cancelled');

create policy "jobs_update_technician_progress" on public.jobs
  for update using (auth.uid() = technician_id and status in ('assigned','en_route','in_progress'))
  with check (status in ('en_route','in_progress','completed'));

-- JOB_UPDATES
create policy "job_updates_select" on public.job_updates
  for select using (
    exists (select 1 from public.jobs j where j.id = job_id
            and (j.client_id = auth.uid() or j.technician_id = auth.uid()))
  );
create policy "job_updates_insert" on public.job_updates
  for insert with check (
    exists (select 1 from public.jobs j where j.id = job_id
            and (j.client_id = auth.uid() or j.technician_id = auth.uid()))
  );

-- JOB_RELEASES
create policy "job_releases_select_own" on public.job_releases
  for select using (auth.uid() = technician_id);

-- REVIEWS
create policy "reviews_select_all" on public.reviews
  for select using (true);
create policy "reviews_insert_own_completed_job" on public.reviews
  for insert with check (
    exists (select 1 from public.jobs j where j.id = job_id
            and j.client_id = auth.uid() and j.status = 'completed')
  );
