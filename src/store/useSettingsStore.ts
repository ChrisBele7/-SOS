import { create } from 'zustand';

export type Lang = 'el' | 'en';

interface SettingsState {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  lang: 'el', // app is Greek-first (Τεχνίτης SOS)
  setLang: (lang) => set({ lang }),
  toggleLang: () => set((s) => ({ lang: s.lang === 'el' ? 'en' : 'el' })),
}));
