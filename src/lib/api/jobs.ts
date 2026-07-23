import { supabase } from '@/lib/supabase';
import type { CreateJobInput, Job, JobStatus, Review } from '@/types/database';

// ============================================================
// READS
// ============================================================

export async function getJob(jobId: string): Promise<Job> {
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', jobId)
    .single();
  if (error) throw error;
  return data as Job;
}

/** A client's own jobs (RLS: auth.uid() = client_id). */
export async function getClientJobs(clientId: string): Promise<Job[]> {
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as Job[];
}

/**
 * Nearby open jobs for a technician. No client-side geo/category filtering is
 * needed — the `jobs_select` RLS policy already restricts rows to pending jobs
 * within the technician's service area / categories / availability, excluding
 * ones they've declined (Architecture Decision #4).
 */
export async function getNearbyJobs(): Promise<Job[]> {
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as Job[];
}

/** The technician's current active (non-terminal) job, if any. */
export async function getActiveJobForTechnician(
  technicianId: string
): Promise<Job | null> {
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('technician_id', technicianId)
    .in('status', ['assigned', 'en_route', 'in_progress'])
    .order('assigned_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data as Job) ?? null;
}

// ============================================================
// WRITES — plain (allowed by RLS)
// ============================================================

/**
 * Create a job — plain insert (RLS: jobs_insert_own).
 * NOTE (Constraint #3): only location_lat/location_lng are written. `location_point`
 * is a generated column computed server-side; never include it in the payload.
 */
export async function createJob(input: CreateJobInput): Promise<Job> {
  const payload: Record<string, unknown> = {
    client_id: input.client_id,
    category: input.category,
    description: input.description ?? null,
    photo_url: input.photo_url ?? null,
    location_lat: input.location_lat,
    location_lng: input.location_lng,
    address: input.address ?? null,
  };
  if (input.id) payload.id = input.id;

  const { data, error } = await supabase
    .from('jobs')
    .insert(payload)
    .select()
    .single();
  if (error) throw error;
  return data as Job;
}

/** Client cancels their own still-pending job — plain update (RLS: jobs_update_client_cancel). */
export async function cancelJob(jobId: string): Promise<Job> {
  const { data, error } = await supabase
    .from('jobs')
    .update({ status: 'cancelled' })
    .eq('id', jobId)
    .select()
    .single();
  if (error) throw error;
  return data as Job;
}

/**
 * Technician progresses their own assigned job forward
 * (assigned -> en_route -> in_progress -> completed) — plain update, allowed by
 * the jobs_update_technician_progress RLS policy. Also appends a job_updates row.
 */
export async function updateJobStatus(
  jobId: string,
  status: Extract<JobStatus, 'en_route' | 'in_progress' | 'completed'>,
  updatedBy: string,
  extra?: { completion_notes?: string; completion_photo_url?: string }
): Promise<Job> {
  const patch: Record<string, unknown> = { status };
  if (extra?.completion_notes !== undefined)
    patch.completion_notes = extra.completion_notes;
  if (extra?.completion_photo_url !== undefined)
    patch.completion_photo_url = extra.completion_photo_url;

  const { data, error } = await supabase
    .from('jobs')
    .update(patch)
    .eq('id', jobId)
    .select()
    .single();
  if (error) throw error;

  await supabase
    .from('job_updates')
    .insert({ job_id: jobId, status, updated_by: updatedBy });

  return data as Job;
}

/**
 * MVP "mark as paid" toggle (no real payment gateway).
 * TODO: the provided migration (Section 4) has no RLS UPDATE policy that grants
 * a client this write on a completed job, so this may be rejected until such a
 * policy is added. Left as-is intentionally — do NOT widen RLS here without an
 * explicit spec change.
 */
export async function markPaid(jobId: string): Promise<Job> {
  const { data, error } = await supabase
    .from('jobs')
    .update({ is_paid: true })
    .eq('id', jobId)
    .select()
    .single();
  if (error) throw error;
  return data as Job;
}

export async function submitReview(
  jobId: string,
  rating: number,
  comment?: string
): Promise<Review> {
  const { data, error } = await supabase
    .from('reviews')
    .insert({ job_id: jobId, rating, comment: comment ?? null })
    .select()
    .single();
  if (error) throw error;
  return data as Review;
}

// ============================================================
// WRITES — state transitions via SECURITY DEFINER RPCs ONLY
// (Constraint #2 / Architecture Decision #7). Never direct UPDATEs.
// ============================================================

/** First-accept-wins (race-safe, atomic in the DB). */
export async function acceptJob(jobId: string): Promise<Job> {
  const { data, error } = await supabase.rpc('accept_job', { p_job_id: jobId });
  if (error) throw error;
  return data as Job;
}

/** Technician removes themselves from a pending job's feed. */
export async function declineJob(jobId: string): Promise<void> {
  const { error } = await supabase.rpc('decline_job', { p_job_id: jobId });
  if (error) throw error;
}

/** Client cancels within the 45s veto window; re-broadcasts to everyone except the vetoed tech. */
export async function vetoJob(jobId: string): Promise<Job> {
  const { data, error } = await supabase.rpc('veto_job', { p_job_id: jobId });
  if (error) throw error;
  return data as Job;
}

/** Technician backs out after the veto window (penalized); re-broadcasts to others. */
export async function releaseJob(jobId: string, reason: string): Promise<Job> {
  const { data, error } = await supabase.rpc('release_job', {
    p_job_id: jobId,
    p_reason: reason,
  });
  if (error) throw error;
  return data as Job;
}
