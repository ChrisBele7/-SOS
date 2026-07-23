// Domain types mirroring the Postgres schema in supabase/migrations/0001_init.sql.
//
// IMPORTANT (Non-Negotiable Constraint #3):
//   `location_point` and `service_area_point` are GENERATED, server-only geography
//   columns. They are intentionally NOT modelled here as writable fields. The app
//   only ever reads/writes the plain lat/lng numbers below.

export type Role = 'client' | 'technician';

export type TradeCategory = 'plumber' | 'electrician' | 'locksmith';

export type JobStatus =
  | 'pending'
  | 'assigned'
  | 'en_route'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface Profile {
  id: string;
  role: Role | null; // NULL until the user picks a role (gates the app)
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface TechnicianDetails {
  id: string;
  trade_categories: TradeCategory[];
  service_area_lat: number | null;
  service_area_lng: number | null;
  service_radius_km: number;
  hourly_rate: number | null;
  availability: boolean;
  penalty_count: number;
  ratings_avg: number;
  completed_jobs: number;
  created_at: string;
}

export interface Job {
  id: string;
  client_id: string;
  technician_id: string | null;
  category: TradeCategory;
  description: string | null;
  photo_url: string | null; // storage path within 'job-photos' (NOT a public URL)
  location_lat: number;
  location_lng: number;
  address: string | null;
  status: JobStatus;
  assigned_at: string | null; // start of the 45s client veto window
  declined_by: string[];
  completion_notes: string | null;
  completion_photo_url: string | null;
  is_paid: boolean;
  created_at: string;
  updated_at: string;
}

export interface JobUpdate {
  id: string;
  job_id: string;
  status: string;
  note: string | null;
  updated_by: string | null;
  created_at: string;
}

export interface JobRelease {
  id: string;
  job_id: string;
  technician_id: string;
  reason: string;
  released_at: string;
}

export interface Review {
  id: string;
  job_id: string;
  rating: number; // 1..5
  comment: string | null;
  created_at: string;
}

// ---- Write payloads (only ever the writable columns) ----

export interface CreateJobInput {
  id?: string; // optional client-generated uuid (so a photo can be uploaded to its folder)
  client_id: string;
  category: TradeCategory;
  description?: string | null;
  photo_url?: string | null; // job-photos storage path
  location_lat: number;
  location_lng: number;
  address?: string | null;
}

export interface TechnicianOnboardingInput {
  trade_categories: TradeCategory[];
  service_area_lat: number;
  service_area_lng: number;
  service_radius_km: number;
  hourly_rate: number;
}

// Live GPS payload carried over the Presence channel (never persisted to a table).
export interface TechnicianPresence {
  lat: number;
  lng: number;
  updated_at: string;
}
