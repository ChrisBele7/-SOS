# Test credentials — Τεχνίτης SOS

Created by `scripts/seed.mjs` (run `yarn seed` with your Supabase URL +
service-role key in the environment). Re-running the seed keeps these accounts
and refreshes a single pending job.

| Role       | Email                   | Password   |
| ---------- | ----------------------- | ---------- |
| Client     | client@technitis.test   | Passw0rd!  |
| Technician | tech@technitis.test     | Passw0rd!  |

**Technician setup:** `technician_details` with `availability = true`,
`trade_categories = [plumber, electrician, locksmith]`, service area = Athens
center (37.9838, 23.7275), radius 15 km.

**Seeded pending job:** category `plumber`, at Ermou 10 Athens (37.9895, 23.7330)
— inside the technician's service area, so it appears in the nearby feed.

> These are throwaway test accounts for a dev Supabase project only.
