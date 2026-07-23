import { create } from 'zustand';
import { jobsApi, realtimeApi, technicianApi } from '@/lib/api';
import { removeChannel, type RealtimeChannel } from '@/lib/supabase';
import { getCurrentCoords } from '@/lib/location';
import { PRESENCE_TRACK_INTERVAL_MS } from '@/constants/categories';
import type {
  Job,
  JobStatus,
  TechnicianOnboardingInput,
} from '@/types/database';

const TERMINAL: JobStatus[] = ['completed', 'cancelled'];

interface TechState {
  nearbyJobs: Job[];
  activeJob: Job | null;
  availability: boolean;

  feedChannel: RealtimeChannel | null;
  jobChannel: RealtimeChannel | null;
  presenceChannel: RealtimeChannel | null;
  trackTimer: ReturnType<typeof setInterval> | null;

  loadNearby: () => Promise<void>;
  subscribeNearby: () => void;
  loadActive: (technicianId: string) => Promise<void>;
  watchJobRow: (jobId: string) => void;

  setAvailability: (userId: string, available: boolean) => Promise<void>;
  updateOnboarding: (
    userId: string,
    input: TechnicianOnboardingInput
  ) => Promise<void>;

  acceptJob: (jobId: string) => Promise<Job>; // RPC
  declineJob: (jobId: string) => Promise<void>; // RPC
  updateJobStatus: (
    jobId: string,
    status: Extract<JobStatus, 'en_route' | 'in_progress' | 'completed'>,
    userId: string,
    extra?: { completion_notes?: string; completion_photo_url?: string }
  ) => Promise<Job>; // plain update (RLS technician progress)
  releaseJob: (jobId: string, reason: string) => Promise<void>; // RPC

  startPresence: (jobId: string) => Promise<void>;
  stopPresence: () => void;
  cleanup: () => void;
}

export const useTechStore = create<TechState>((set, get) => ({
  nearbyJobs: [],
  activeJob: null,
  availability: false,
  feedChannel: null,
  jobChannel: null,
  presenceChannel: null,
  trackTimer: null,

  loadNearby: async () => {
    const jobs = await jobsApi.getNearbyJobs();
    set({ nearbyJobs: jobs });
  },

  subscribeNearby: () => {
    if (get().feedChannel) return;
    const feedChannel = realtimeApi.subscribeToNearbyJobs((job, event) => {
      set((s) => {
        const others = s.nearbyJobs.filter((j) => j.id !== job.id);
        const keep = event !== 'DELETE' && job.status === 'pending';
        return { nearbyJobs: keep ? [job, ...others] : others };
      });
    });
    set({ feedChannel });
  },

  loadActive: async (technicianId) => {
    const job = await jobsApi.getActiveJobForTechnician(technicianId);
    set({ activeJob: job, availability: job ? false : get().availability });
    if (job) get().watchJobRow(job.id);
  },

  watchJobRow: (jobId) => {
    removeChannel(get().jobChannel);
    const jobChannel = realtimeApi.subscribeToJob(jobId, (job) => {
      if (TERMINAL.includes(job.status)) {
        get().stopPresence();
        set({ activeJob: null });
      } else {
        set({ activeJob: job });
      }
    });
    set({ jobChannel });
  },

  setAvailability: async (userId, available) => {
    // No manual override while a job is active (DB owns the flag then).
    if (get().activeJob) return;
    const td = await technicianApi.setAvailability(userId, available);
    set({ availability: td.availability });
    if (td.availability) await get().loadNearby();
    else set({ nearbyJobs: [] });
  },

  updateOnboarding: async (userId, input) => {
    const td = await technicianApi.createTechnicianDetails(userId, input);
    set({ availability: td.availability });
  },

  acceptJob: async (jobId) => {
    const job = await jobsApi.acceptJob(jobId); // atomic first-accept-wins
    set((s) => ({
      activeJob: job,
      availability: false, // DB trigger already flipped this
      nearbyJobs: s.nearbyJobs.filter((j) => j.id !== jobId),
    }));
    get().watchJobRow(job.id);
    return job;
  },

  declineJob: async (jobId) => {
    await jobsApi.declineJob(jobId);
    set((s) => ({ nearbyJobs: s.nearbyJobs.filter((j) => j.id !== jobId) }));
  },

  updateJobStatus: async (jobId, status, userId, extra) => {
    const job = await jobsApi.updateJobStatus(jobId, status, userId, extra);
    if (TERMINAL.includes(status)) {
      get().stopPresence();
      set({ activeJob: null, availability: true });
    } else {
      set({ activeJob: job });
      if (status === 'en_route') await get().startPresence(jobId);
      else get().stopPresence(); // arrived / in_progress -> stop tracking
    }
    return job;
  },

  releaseJob: async (jobId, reason) => {
    await jobsApi.releaseJob(jobId, reason); // penalized, re-broadcasts
    get().stopPresence();
    removeChannel(get().jobChannel);
    set({ activeJob: null, availability: true, jobChannel: null });
  },

  startPresence: async (jobId) => {
    if (get().presenceChannel) return;
    const channel = realtimeApi.joinTechnicianPresence(jobId);
    // push one sample immediately, then every 3–5s
    const push = async () => {
      try {
        const { lat, lng } = await getCurrentCoords();
        await realtimeApi.trackTechnicianLocation(channel, lat, lng);
      } catch {
        // ignore transient GPS errors
      }
    };
    void push();
    const trackTimer = setInterval(push, PRESENCE_TRACK_INTERVAL_MS);
    set({ presenceChannel: channel, trackTimer });
  },

  stopPresence: () => {
    const { trackTimer, presenceChannel } = get();
    if (trackTimer) clearInterval(trackTimer);
    removeChannel(presenceChannel);
    set({ presenceChannel: null, trackTimer: null });
  },

  cleanup: () => {
    get().stopPresence();
    removeChannel(get().feedChannel);
    removeChannel(get().jobChannel);
    set({
      feedChannel: null,
      jobChannel: null,
      nearbyJobs: [],
      activeJob: null,
    });
  },
}));
