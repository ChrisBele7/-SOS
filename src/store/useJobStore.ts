import { create } from 'zustand';
import { jobsApi, realtimeApi } from '@/lib/api';
import { removeChannel, type RealtimeChannel } from '@/lib/supabase';
import type { CreateJobInput, Job, TechnicianPresence } from '@/types/database';

const ACTIVE_STATUSES: Job['status'][] = [
  'pending',
  'assigned',
  'en_route',
  'in_progress',
];

function byNewest(a: Job, b: Job) {
  return b.created_at.localeCompare(a.created_at);
}

interface JobState {
  activeJob: Job | null;
  jobHistory: Job[];
  techLocation: TechnicianPresence | null;

  feedChannel: RealtimeChannel | null;
  presenceChannel: RealtimeChannel | null;

  loadJobs: (clientId: string) => Promise<void>;
  subscribe: (clientId: string) => void;
  applyChange: (job: Job) => void;

  createJob: (input: CreateJobInput) => Promise<Job>;
  vetoJob: (jobId: string) => Promise<void>; // RPC
  cancelJob: (jobId: string) => Promise<void>; // plain update (RLS pending)
  markPaid: (jobId: string) => Promise<void>;
  submitReview: (jobId: string, rating: number, comment?: string) => Promise<void>;

  watchPresence: (jobId: string) => void;
  stopPresence: () => void;
  cleanup: () => void;
}

export const useJobStore = create<JobState>((set, get) => ({
  activeJob: null,
  jobHistory: [],
  techLocation: null,
  feedChannel: null,
  presenceChannel: null,

  loadJobs: async (clientId) => {
    const jobs = await jobsApi.getClientJobs(clientId);
    const active = jobs.find((j) => ACTIVE_STATUSES.includes(j.status)) ?? null;
    set({ jobHistory: jobs, activeJob: active });
    if (active?.status === 'en_route') get().watchPresence(active.id);
  },

  subscribe: (clientId) => {
    if (get().feedChannel) return;
    const feedChannel = realtimeApi.subscribeToClientJobs(clientId, (job) =>
      get().applyChange(job)
    );
    set({ feedChannel });
  },

  applyChange: (job) => {
    set((s) => {
      const history = [job, ...s.jobHistory.filter((j) => j.id !== job.id)].sort(
        byNewest
      );
      const isActive = ACTIVE_STATUSES.includes(job.status);
      const activeJob = isActive
        ? job
        : s.activeJob?.id === job.id
          ? null
          : s.activeJob;
      return { jobHistory: history, activeJob };
    });

    const active = get().activeJob;
    if (active?.status === 'en_route') {
      get().watchPresence(active.id);
    } else if (get().presenceChannel) {
      get().stopPresence();
    }
  },

  createJob: async (input) => {
    const job = await jobsApi.createJob(input);
    set((s) => ({
      activeJob: job,
      jobHistory: [job, ...s.jobHistory].sort(byNewest),
    }));
    return job;
  },

  vetoJob: async (jobId) => {
    const job = await jobsApi.vetoJob(jobId);
    set({ activeJob: job });
  },

  cancelJob: async (jobId) => {
    const job = await jobsApi.cancelJob(jobId);
    get().applyChange(job);
  },

  markPaid: async (jobId) => {
    const job = await jobsApi.markPaid(jobId);
    get().applyChange(job);
  },

  submitReview: async (jobId, rating, comment) => {
    await jobsApi.submitReview(jobId, rating, comment);
  },

  watchPresence: (jobId) => {
    if (get().presenceChannel) return;
    const presenceChannel = realtimeApi.subscribeToTechnicianPresence(
      jobId,
      (loc) => set({ techLocation: loc })
    );
    set({ presenceChannel });
  },

  stopPresence: () => {
    removeChannel(get().presenceChannel);
    set({ presenceChannel: null, techLocation: null });
  },

  cleanup: () => {
    removeChannel(get().feedChannel);
    removeChannel(get().presenceChannel);
    set({
      feedChannel: null,
      presenceChannel: null,
      techLocation: null,
      activeJob: null,
      jobHistory: [],
    });
  },
}));
