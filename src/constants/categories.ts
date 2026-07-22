import type { TradeCategory } from '@/types/database';

// Trade categories with bilingual labels (Greek / English) and hardcoded
// estimated price ranges (EUR) used by NewJobRequestScreen. No pricing engine —
// these are static MVP estimates.
export interface CategoryMeta {
  key: TradeCategory;
  label_el: string;
  label_en: string;
  icon: string; // lucide-react-native icon name (used by the UI in Phase 2)
  estimateEur: { min: number; max: number };
}

export const CATEGORIES: CategoryMeta[] = [
  {
    key: 'plumber',
    label_el: 'Υδραυλικός',
    label_en: 'Plumber',
    icon: 'wrench',
    estimateEur: { min: 40, max: 120 },
  },
  {
    key: 'electrician',
    label_el: 'Ηλεκτρολόγος',
    label_en: 'Electrician',
    icon: 'zap',
    estimateEur: { min: 50, max: 150 },
  },
  {
    key: 'locksmith',
    label_el: 'Κλειδαράς',
    label_en: 'Locksmith',
    icon: 'key-round',
    estimateEur: { min: 60, max: 180 },
  },
];

export const CATEGORY_BY_KEY: Record<TradeCategory, CategoryMeta> =
  CATEGORIES.reduce(
    (acc, c) => {
      acc[c.key] = c;
      return acc;
    },
    {} as Record<TradeCategory, CategoryMeta>
  );

export const VETO_WINDOW_SECONDS = 45;
export const PRESENCE_TRACK_INTERVAL_MS = 4000; // 3–5s window per spec
