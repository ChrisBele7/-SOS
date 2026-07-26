# Τεχνίτης SOS

On-demand emergency home repairs (plumber, electrician, locksmith) connecting clients with nearby technicians — real-time job dispatch, live location tracking, and job status updates.

**Stack:** React Native (Expo, TypeScript) · Supabase (Postgres + PostGIS, Auth, Storage, Realtime) · React Navigation · react-native-maps · Zustand · NativeWind.

> **Build status:** Complete. Database schema + Supabase client/API layer (Phase 1) and the React Native app — Zustand stores, navigation, and all screens (Phase 2) — are implemented. UI is bilingual (Ελληνικά / English, toggle in the header/Profile).

---

## Architecture at a glance (binding decisions)

- **Live technician location is Presence-only.** There is **no** locations table and **no** `postgres_changes` for GPS — coordinates flow through a Realtime **Presence** channel `job:<jobId>` via `channel.track()` every ~4s while `en_route`.
- **Sensitive state transitions go through `SECURITY DEFINER` RPCs**, never direct `UPDATE`s: `accept_job`, `decline_job`, `veto_job`, `release_job`.
- **Generated geography columns (`location_point`, `service_area_point`) are server-only.** The app reads/writes plain `*_lat` / `*_lng` numbers only; Postgres computes the geography automatically for spatial RLS.

---

## 1. Prerequisites

- Node.js 18+ and a package manager (`yarn` or `npm`).
- Expo tooling: `npm i -g expo` (optional; `npx expo` also works).
- A Supabase project (free tier is fine).
- For Android maps: a **Google Maps SDK for Android** API key (iOS uses Apple Maps by default).

---

## 2. Create the Supabase project & enable PostGIS

1. Create a new project at https://supabase.com/dashboard.
2. Enable **PostGIS**: Dashboard → **Database → Extensions** → search `postgis` → enable. (`pgcrypto` is enabled by the migration.)

---

## 3. Run the SQL migrations

Open **SQL Editor** in the Supabase Dashboard and run, in order:

1. `supabase/migrations/0001_init.sql` — extensions, tables, triggers, the four RPCs, and Row Level Security policies.
2. `supabase/migrations/0002_storage.sql` — creates the `job-photos` (private) and `avatars` (public) buckets and their storage policies.
3. `supabase/migrations/0003_mark_job_paid.sql` — the `mark_job_paid` RPC (client marks a completed job as paid).

> If you use the Supabase CLI instead: `supabase db push` (or `supabase migration up`) with these files in `supabase/migrations/`.

### What the schema gives you
- `profiles` (auto-created on signup by a trigger, `role = NULL` until chosen).
- `technician_details`, `jobs`, `job_updates`, `job_releases`, `reviews`.
- RPCs: `accept_job`, `decline_job`, `veto_job`, `release_job`, `mark_job_paid`.
- Triggers: auto `updated_at`; availability auto-flips across the job lifecycle; `completed_jobs` increment.
- RLS: technicians only *see* pending jobs within their service radius / categories (PostGIS `ST_DWithin`).

### Enable Realtime on the `jobs` table (required)

The dispatch/status sync uses Realtime `postgres_changes` on `jobs` (RLS-filtered per user). Enable it once:

- **Dashboard:** Database → **Replication** → `supabase_realtime` → add the `public.jobs` table, **or** run:

```sql
alter publication supabase_realtime add table public.jobs;
```

> Live GPS uses **Presence** (channel `job:<jobId>`), which needs no publication and no table.

---

## 4. Create the Storage buckets

`0002_storage.sql` creates both buckets programmatically. If you prefer the Dashboard (**Storage → New bucket**):

- **`job-photos`** — **Private**. Path convention `job-photos/{job_id}/{filename}`. Served only via `createSignedUrl()`.
- **`avatars`** — **Public**. Path convention `avatars/{user_id}/{filename}`.

Either way, make sure the four policies in `0002_storage.sql` are applied to `storage.objects`.

---

## 5. Environment variables

Copy `.env.example` to `.env` and fill in your project values (Dashboard → **Project Settings → API**):

```bash
cp .env.example .env
```

```
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

For Android maps, add your key in `app.json` → `android.config.googleMaps.apiKey` (currently a `TODO` placeholder).

---

## 6. Install dependencies

```bash
yarn install
# align native module versions with your Expo SDK:
npx expo install --fix
```

---

## 7. Start the dev server

```bash
npx expo start
```

Then press `i` (iOS simulator), `a` (Android emulator), or scan the QR code with **Expo Go**.

> `react-native-maps` requires a Dev Client or a native build (it does not run in Expo Go on all platforms). If needed: `npx expo run:android` / `npx expo run:ios`, or build a Dev Client with EAS.

---

## 8. Seed test data (optional)

Populate one client, one available technician (with `technician_details`), and
one pending job so you can test the accept → veto → en_route flow immediately.

This uses the Supabase **Admin API**, so it needs your **service_role** key
(Project Settings → API). That key is a secret: it is only read by the local
script and is **never** imported by the app. Do not commit it.

```bash
# option A: inline env vars
SUPABASE_URL=https://YOUR_REF.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY \
yarn seed

# option B: env file (Node 20.6+), create .env.seed then:
node --env-file=.env.seed scripts/seed.mjs
```

Seeded accounts (also in `memory/test_credentials.md`):

| Role       | Email                 | Password  |
| ---------- | --------------------- | --------- |
| Client     | client@technitis.test | Passw0rd! |
| Technician | tech@technitis.test   | Passw0rd! |

Re-running the seed keeps the accounts and refreshes a single pending job.

---

## Project structure

```
.
├── App.tsx                     # Providers + NavigationContainer + RootNavigator
├── app.json                    # Expo config (permissions, maps key placeholder)
├── global.css                  # Tailwind directives (NativeWind)
├── tailwind.config.js          # SOS color palette
├── supabase/migrations/
│   ├── 0001_init.sql           # schema + RPCs + triggers + RLS
│   └── 0002_storage.sql        # buckets + storage policies
└── src/
    ├── constants/categories.ts # trades, bilingual labels, price estimates, veto window
    ├── i18n/index.ts           # EL/EN dictionary + useT() hook
    ├── types/database.ts       # TypeScript models of the schema
    ├── lib/
    │   ├── supabase.ts         # client, auth-state helper, channel teardown helper
    │   ├── location.ts         # expo-location helpers
    │   ├── uuid.ts             # client-side job id (for photo folder)
    │   └── api/                # UI-free data layer
    │       ├── auth.ts         # signup/login, profile, role selection
    │       ├── technician.ts   # onboarding, availability
    │       ├── jobs.ts         # createJob + RPC wrappers (accept/decline/veto/release)
    │       ├── storage.ts      # job photo (signed URL) + avatar (public) uploads
    │       └── realtime.ts     # postgres_changes feeds + Presence GPS channel
    ├── store/                  # Zustand: useAuthStore, useJobStore, useTechStore, useSettingsStore
    ├── components/             # ui, JobCard, PinMap, TrackMap, Avatar, SignedImage, StarRating, LangToggle
    ├── navigation/             # RootNavigator (auth → role → onboarding gates → tabs + modals)
    └── screens/                # Auth, RoleSelection, TechnicianOnboarding, Client/Technician home,
                                # NewJobRequest, JobTracking, JobDetail, Profile
```

> **Note:** runtime was not exercised in the build sandbox (no device/emulator or Supabase env there). The full TypeScript project compiles cleanly (`npx tsc --noEmit`); run it locally on a device/emulator against your Supabase project to try the flows end-to-end.

---

## Out of scope (MVP)

Video calling · real payment gateway (only the `is_paid` toggle) · push notifications (all dispatch/accept/veto notices are in-app Realtime UI) · admin dashboard · audio. These are left as `// TODO:` where relevant.
