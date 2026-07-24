# Τεχνίτης SOS — PRD / Build Log

## Problem statement
On-demand emergency home repairs app (plumber, electrician, locksmith) connecting clients with nearby technicians. Real-time job dispatch ("first-accept with 45s client veto window"), ephemeral live GPS tracking, job status lifecycle. Built to a fixed, prescriptive spec — no features beyond spec.

## Stack (binding)
React Native (Expo managed, TS) · Supabase (Postgres+PostGIS, Auth, Storage, Realtime) · React Navigation · react-native-maps · Zustand · NativeWind. Runs locally via Expo — NOT inside the web preview.

## Non-negotiable constraints
1. No location table / no postgres_changes for GPS — Presence-only on `job:<jobId>` via `channel.track()`.
2. State transitions (accept/decline/veto/release) go ONLY through SECURITY DEFINER RPCs — never direct UPDATEs; do not widen RLS UPDATE policies.
3. Generated geo columns (`location_point`, `service_area_point`) are server-only; app reads/writes plain lat/lng only.

## Personas
- Client: posts an emergency job, watches dispatch + 45s veto window, tracks technician live, rates + marks paid.
- Technician: onboards (trades, hourly rate, service area/radius), sees server-filtered nearby jobs, accepts/declines, progresses status, can release (penalized).

## Build phases
- [x] Phase 1 (DONE 2026-06): SQL migration (schema, 4 RPCs, triggers, RLS), storage buckets+policies, Supabase client + auth-state helper, UI-free API/data layer (auth/jobs/technician/storage/realtime), TS types, constants (bilingual categories + price estimates), Expo/NativeWind config, README. `tsc --noEmit` passes clean.
- [x] Phase 2 (DONE 2026-06): Zustand stores (useAuthStore/useJobStore/useTechStore + useSettingsStore for lang), navigation (auth stack → role gate → onboarding gate → tabs + modal group), all 9 Section-7 screens, i18n (EL/EN dictionary + useT), reusable components (ui/JobCard/PinMap/TrackMap/Avatar/SignedImage/StarRating/LangToggle), SOS dark palette. `tsc --noEmit` passes clean. Live GPS = Presence-only; transitions = RPC-only; generated geo cols never written.

## Testing status
- Runtime NOT exercised in sandbox: it's an Expo RN app + external Supabase, no device/emulator or EXPO_PUBLIC env available here, and the web-based testing agent cannot drive a native RN app. Validation = full-project `npx tsc --noEmit` (green). User must run locally on device/emulator against their Supabase project.
- Required Supabase dashboard step documented: enable Realtime on `public.jobs` (add to `supabase_realtime` publication). Presence needs no publication.

## Known spec gaps (do not silently patch)
- `markPaid`: RESOLVED 2026-06 — user added a `mark_job_paid` SECURITY DEFINER RPC (checks client_id=auth.uid() + status='completed'). `jobsApi.markPaid` now calls `supabase.rpc('mark_job_paid', { p_job_id })` then re-fetches the row, consistent with accept/decline/veto/release. No direct table UPDATE, no RLS widening.

## Seed / test data
- `scripts/seed.mjs` (run `yarn seed`) uses the Supabase Admin API (SERVICE ROLE key via env, never bundled) to create: client + technician accounts, technician_details (availability=true, all trades, Athens 15km), and one pending plumber job inside the service area. Credentials recorded in `memory/test_credentials.md`.

## Out of scope (MVP, // TODO only)
Video calling, real payment gateway (only `is_paid` toggle), push notifications (in-app Realtime only, no expo-notifications), admin dashboard, audio.

## Env / setup notes
- `@supabase/supabase-js` pinned to 2.49.4 (latest requires Node >=22; sandbox has Node 20).
- Env vars: EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY (.env, from .env.example).
- Android maps need Google Maps API key in app.json (TODO placeholder).
