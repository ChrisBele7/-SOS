#!/usr/bin/env node
/**
 * Τεχνίτης SOS — seed script
 * -------------------------------------------------------------------
 * Creates repeatable test data so you can exercise the
 * accept → veto → en_route (Presence) flow without hand-building data:
 *
 *   • 1 client account
 *   • 1 technician account (technician_details filled, availability = true)
 *   • 1 pending job (plumber, inside the technician's service area)
 *
 * Uses the Supabase Admin API, so it needs your SERVICE ROLE key.
 * This key is a secret — it is only used by this local script and is NEVER
 * imported by the app. Do not commit it.
 *
 * Usage:
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/seed.mjs
 *   # or, with a local env file (Node 20.6+):
 *   node --env-file=.env.seed scripts/seed.mjs
 *
 * .env.seed example:
 *   SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
 * -------------------------------------------------------------------
 */
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL =
  process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    '\n✗ Missing env. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.\n' +
      '  Find the service_role key in Supabase → Project Settings → API.\n'
  );
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// --- Test accounts -------------------------------------------------
const CLIENT = {
  email: 'client@technitis.test',
  password: 'Passw0rd!',
  full_name: 'Maria Client / Μαρία Πελάτης',
  role: 'client',
};
const TECH = {
  email: 'tech@technitis.test',
  password: 'Passw0rd!',
  full_name: 'Giorgos Technician / Γιώργος Τεχνίτης',
  role: 'technician',
};

// Athens center — technician service area + nearby job.
const ATHENS = { lat: 37.9838, lng: 23.7275 };
const JOB_LOCATION = { lat: 37.9895, lng: 23.733 }; // ~1 km away (well inside radius)

async function findUserByEmail(email) {
  // Small test projects: a single page is plenty.
  const { data, error } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (error) throw error;
  return data.users.find((u) => u.email === email) ?? null;
}

async function ensureUser({ email, password, full_name, role }) {
  let user = await findUserByEmail(email);
  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error) throw error;
    user = data.user;
    console.log(`  + created auth user ${email}`);
  } else {
    console.log(`  = auth user ${email} already exists`);
  }

  // Set role + name (service role bypasses RLS). Upsert in case the
  // handle_new_user trigger row is not there for any reason.
  const { error: pErr } = await admin
    .from('profiles')
    .upsert({ id: user.id, role, full_name }, { onConflict: 'id' });
  if (pErr) throw pErr;

  return user;
}

async function main() {
  console.log(`\nSeeding ${SUPABASE_URL} …\n`);

  console.log('Accounts:');
  const client = await ensureUser(CLIENT);
  const tech = await ensureUser(TECH);

  // Technician details — available, covers all trades, 15km around Athens.
  // NOTE: we never write service_area_point (generated column).
  const { error: tdErr } = await admin.from('technician_details').upsert(
    {
      id: tech.id,
      trade_categories: ['plumber', 'electrician', 'locksmith'],
      service_area_lat: ATHENS.lat,
      service_area_lng: ATHENS.lng,
      service_radius_km: 15,
      hourly_rate: 45,
      availability: true,
      penalty_count: 0,
      ratings_avg: 4.8,
      completed_jobs: 12,
    },
    { onConflict: 'id' }
  );
  if (tdErr) throw tdErr;
  console.log('\nTechnician details: availability=true, trades=[plumber,electrician,locksmith], radius=15km');

  // Fresh pending job: clear any leftover pending seed jobs for this client.
  const { error: delErr } = await admin
    .from('jobs')
    .delete()
    .eq('client_id', client.id)
    .eq('status', 'pending');
  if (delErr) throw delErr;

  const { data: job, error: jobErr } = await admin
    .from('jobs')
    .insert({
      client_id: client.id,
      category: 'plumber',
      description: 'Leaking kitchen sink / Διαρροή στον νεροχύτη κουζίνας',
      address: 'Ermou 10, Athens',
      location_lat: JOB_LOCATION.lat,
      location_lng: JOB_LOCATION.lng,
      status: 'pending',
    })
    .select()
    .single();
  if (jobErr) throw jobErr;

  console.log('\n✓ Seed complete.\n');
  console.log('──────────────────────────────────────────────');
  console.log('CLIENT      ', CLIENT.email, '/', CLIENT.password);
  console.log('TECHNICIAN  ', TECH.email, '/', TECH.password);
  console.log('PENDING JOB ', job.id, `(${job.category}) @ ${job.address}`);
  console.log('──────────────────────────────────────────────');
  console.log(
    '\nTry it: log in as the technician (availability is on) to see the job in the\n' +
      'nearby feed and Accept it; log in as the client to watch the 45s veto window,\n' +
      'then set the technician en_route to see the live Presence marker move.\n'
  );
}

main().catch((e) => {
  console.error('\n✗ Seed failed:', e.message ?? e);
  process.exit(1);
});
