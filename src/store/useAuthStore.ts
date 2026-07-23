import { create } from 'zustand';
import { authApi, technicianApi } from '@/lib/api';
import { subscribeToAuthState, type Session } from '@/lib/supabase';
import type { Profile, Role, TechnicianDetails } from '@/types/database';

interface AuthState {
  session: Session | null;
  profile: Profile | null;
  technicianDetails: TechnicianDetails | null;
  loading: boolean; // initial bootstrap
  unsub: (() => void) | null;

  init: () => void;
  loadProfile: (userId: string) => Promise<void>;
  refresh: () => Promise<void>;
  setRole: (role: Role) => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  profile: null,
  technicianDetails: null,
  loading: true,
  unsub: null,

  init: () => {
    if (get().unsub) return; // guard against double-init
    authApi
      .getSession()
      .then(async (session) => {
        set({ session });
        if (session) await get().loadProfile(session.user.id);
      })
      .catch(() => {})
      .finally(() => set({ loading: false }));

    const unsub = subscribeToAuthState(async (session) => {
      set({ session });
      if (session) {
        await get().loadProfile(session.user.id);
      } else {
        set({ profile: null, technicianDetails: null });
      }
    });
    set({ unsub });
  },

  loadProfile: async (userId) => {
    const profile = await authApi.getProfile(userId);
    let technicianDetails: TechnicianDetails | null = null;
    if (profile.role === 'technician') {
      technicianDetails = await technicianApi.getTechnicianDetails(userId);
    }
    set({ profile, technicianDetails });
  },

  refresh: async () => {
    const session = get().session;
    if (session) await get().loadProfile(session.user.id);
  },

  setRole: async (role) => {
    const session = get().session;
    if (!session) return;
    const profile = await authApi.setRole(session.user.id, role);
    set({ profile });
  },

  signOut: async () => {
    await authApi.signOut();
    set({ session: null, profile: null, technicianDetails: null });
  },
}));
