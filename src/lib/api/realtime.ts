import { supabase, type RealtimeChannel } from '@/lib/supabase';
import type { Job, TechnicianPresence } from '@/types/database';

// ============================================================
// MECHANISM 1 — Job dispatch & status sync: postgres_changes on `jobs`.
// RLS is respected by Realtime, so each subscriber only receives rows the
// jobs_select policy allows. No manual client-side filtering (Section 6.1).
// ============================================================

type JobChangeHandler = (job: Job, event: 'INSERT' | 'UPDATE' | 'DELETE') => void;

/** A client's own jobs (explicit filter is a courtesy; RLS enforces it anyway). */
export function subscribeToClientJobs(
  clientId: string,
  handler: JobChangeHandler
): RealtimeChannel {
  return supabase
    .channel(`client-jobs:${clientId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'jobs',
        filter: `client_id=eq.${clientId}`,
      },
      (payload) =>
        handler(
          (payload.new ?? payload.old) as Job,
          payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE'
        )
    )
    .subscribe();
}

/**
 * The technician's nearby-jobs feed. No filter is passed on purpose: the
 * jobs_select RLS policy (category + radius + availability + declined_by) is the
 * filter, server-side (Architecture Decision #4).
 */
export function subscribeToNearbyJobs(handler: JobChangeHandler): RealtimeChannel {
  return supabase
    .channel('nearby-jobs')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'jobs' },
      (payload) =>
        handler(
          (payload.new ?? payload.old) as Job,
          payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE'
        )
    )
    .subscribe();
}

/** Live sync for a single job row (both sides watch the active job). */
export function subscribeToJob(
  jobId: string,
  handler: JobChangeHandler
): RealtimeChannel {
  return supabase
    .channel(`job-row:${jobId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'jobs',
        filter: `id=eq.${jobId}`,
      },
      (payload) => handler(payload.new as Job, 'UPDATE')
    )
    .subscribe();
}

// ============================================================
// MECHANISM 2 — Live GPS: ephemeral Realtime PRESENCE on `job:<jobId>`.
// NOTHING is written to a table (Constraint #1). Technician calls track()
// every 3–5s while en_route; client reads presence state as a moving marker.
// ============================================================

const presenceChannelName = (jobId: string) => `job:${jobId}`;

/**
 * CLIENT side: join the job's presence channel and receive the technician's
 * live coordinates. Returns the channel — remember to removeChannel() on
 * completion or when leaving en_route/in_progress.
 */
export function subscribeToTechnicianPresence(
  jobId: string,
  onLocation: (loc: TechnicianPresence) => void
): RealtimeChannel {
  const channel = supabase.channel(presenceChannelName(jobId), {
    config: { presence: { key: 'technician' } },
  });

  channel
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState<TechnicianPresence>();
      const entries = Object.values(state).flat();
      const latest = entries[entries.length - 1];
      if (latest) onLocation(latest);
    })
    .subscribe();

  return channel;
}

/**
 * TECHNICIAN side: join the presence channel so track() can push coordinates.
 * Call this once (e.g. when status becomes en_route), then call
 * trackTechnicianLocation() on your 3–5s interval.
 */
export function joinTechnicianPresence(jobId: string): RealtimeChannel {
  const channel = supabase.channel(presenceChannelName(jobId), {
    config: { presence: { key: 'technician' } },
  });
  channel.subscribe();
  return channel;
}

/** Push one GPS sample into presence state (no DB write). */
export async function trackTechnicianLocation(
  channel: RealtimeChannel,
  lat: number,
  lng: number
): Promise<void> {
  const payload: TechnicianPresence = {
    lat,
    lng,
    updated_at: new Date().toISOString(),
  };
  await channel.track(payload);
}
