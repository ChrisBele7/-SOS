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
- [ ] Phase 2 (PENDING USER CONFIRMATION): Zustand stores (useAuthStore/useJobStore/useTechStore), navigation (auth stack, role gate, onboarding gate, tabs, modal stack), all screens (Section 7). Bilingual EL/EN UI. SOS palette (sos red / ink dark / beacon amber / safe green).

## Known spec gaps (do not silently patch)
- `markPaid`: provided migration has no RLS UPDATE policy granting a client this write on a completed job → may be rejected by RLS. Left as plain update with a `// TODO` note; do not widen RLS without explicit spec change.

## Out of scope (MVP, // TODO only)
Video calling, real payment gateway (only `is_paid` toggle), push notifications (in-app Realtime only, no expo-notifications), admin dashboard, audio.

## Env / setup notes
- `@supabase/supabase-js` pinned to 2.49.4 (latest requires Node >=22; sandbox has Node 20).
- Env vars: EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY (.env, from .env.example).
- Android maps need Google Maps API key in app.json (TODO placeholder).
