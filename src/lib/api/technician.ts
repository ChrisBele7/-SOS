import { supabase } from '@/lib/supabase';
import type {
  TechnicianDetails,
  TechnicianOnboardingInput,
} from '@/types/database';

export async function getTechnicianDetails(
  userId: string
): Promise<TechnicianDetails | null> {
  const { data, error } = await supabase
    .from('technician_details')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return (data as TechnicianDetails) ?? null;
}

/**
 * Create the technician_details row (onboarding gate).
 * NOTE (Constraint #3): we only write the plain lat/lng numbers. `service_area_point`
 * is a generated geography column computed by Postgres — never include it here.
 */
export async function createTechnicianDetails(
  userId: string,
  input: TechnicianOnboardingInput
): Promise<TechnicianDetails> {
  const { data, error } = await supabase
    .from('technician_details')
    .insert({
      id: userId,
      trade_categories: input.trade_categories,
      service_area_lat: input.service_area_lat,
      service_area_lng: input.service_area_lng,
      service_radius_km: input.service_radius_km,
      hourly_rate: input.hourly_rate,
    })
    .select()
    .single();
  if (error) throw error;
  return data as TechnicianDetails;
}

export async function updateTechnicianDetails(
  userId: string,
  fields: Partial<TechnicianOnboardingInput>
): Promise<TechnicianDetails> {
  const { data, error } = await supabase
    .from('technician_details')
    .update(fields)
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data as TechnicianDetails;
}

/**
 * Manual availability toggle. Only meaningful when the technician has no active job —
 * during a job the DB trigger (handle_job_status_change) owns this flag and there is
 * no manual override (Architecture Decision #6).
 */
export async function setAvailability(
  userId: string,
  available: boolean
): Promise<TechnicianDetails> {
  const { data, error } = await supabase
    .from('technician_details')
    .update({ availability: available })
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data as TechnicianDetails;
}
