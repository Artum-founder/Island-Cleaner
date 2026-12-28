# Architecture

*This explains how the app is built, what it depends on, and how to set it up elsewhere.*

A React web app talks to an Express API. The API keeps data, accounts and photos in a Supabase project.

```mermaid
flowchart LR
  P[Phone or computer<br/>React web app] -->|/api| A[Express API]
  P -->|asks for email code| AU[Supabase Auth]
  P -->|uploads photo to a one-time address| S[(Private photo bucket)]
  P -->|map pictures| OSM[OpenStreetMap tiles]
  A -->|one SQL function| DB[(Own database schema)]
  A --> S
  A -->|checks sign-in| AU
  A -->|city search| N[Nominatim]
  A -->|opens short links| M[Google and Apple Maps]
```

## Tech stack

| Part | Uses |
|---|---|
| Code | TypeScript, Node.js 24, pnpm workspaces |
| Web app | React, Vite, Tailwind CSS, Wouter, React Query, Framer Motion, Leaflet |
| API | Express 5, Zod, Pino logs |
| Database | Supabase Postgres, queried with Drizzle |
| Accounts | Supabase Auth, emailed codes, then the app's own cookie session (30 days) |
| Photos | Private Supabase Storage bucket, served by the API |
| Hosting | Replit |

## How the parts connect

- `lib/api-spec/openapi.yaml` describes the API. `pnpm --filter @workspace/api-spec run codegen` writes `lib/api-client-react` and `lib/api-zod`.
- Some routes are called directly without generated code, for example `/api/auth/config` and `/api/auth/session`.
- The database has no direct connection. Each query goes to one SQL function (`lib/db/src/index.ts`). There is **no `db.transaction()`**: writes that must succeed together go in one SQL statement.
- A published app uses the schema `island_cleaner` and bucket `island-cleaner`. Everything else uses `island_cleaner_dev` and `island-cleaner-dev`. The app decides this from `REPLIT_DEPLOYMENT`.

## Data model

| Table | Holds |
|---|---|
| `users` | Profile, XP, points spent, city, home spot, team, organisation |
| `sessions` | Sign-ins |
| `trash_spots` | Pins: location, photo, priority, state |
| `trash_spot_votes` | Who confirmed a pin |
| `cleanup_reports` | After photos and their state |
| `cleanup_votes` | Who confirmed or disputed a cleanup |
| `teams` | Teams |
| `partners` | Organisations and their invite codes |
| `rewards` | What organisations offer |
| `redemptions` | Reward codes |
| `achievements`, `user_achievements` | Badges |

Tables are defined in `lib/db/src/schema/`. The SQL that creates them is `lib/db/supabase-setup.sql`. Change both together, for both schemas.

## Outside services

| Service | For | Key needed |
|---|---|---|
| Supabase | Accounts, data, photos, sign-in emails | Yes |
| OpenStreetMap tiles | Map pictures | No. Follow their usage policy |
| Nominatim | City search, on submit only | No. At most 1 request per second |
| Google and Apple Maps | Opening pasted short links, "open in maps" links | No |
| Google Fonts | Fonts | No |

## Environment variables

| Name | Secret | For |
|---|---|---|
| `SUPABASE_URL` | No | Address of the Supabase project |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | No (the browser receives it) | Asking for sign-in codes |
| `SUPABASE_SERVICE_ROLE_KEY` | **Yes. Full access to the whole Supabase project** | Data and photos |
| `SUPERADMIN_EMAIL` | Keep private | Admin sign-in emails, separated by commas |
| `PORT` | No | Port for each service |
| `BASE_PATH` | No | Web app path, usually `/` |
| `LOG_LEVEL`, `NODE_ENV` | No | Logging and build mode |
| `REPLIT_DEPLOYMENT`, `REPL_ID` | Set by Replit | Live or test data; Replit dev tools |
| `DATABASE_URL` | Yes | Only read by `lib/db/drizzle.config.ts`. The app does not use it |

## Set up your own Supabase project

These steps come from the code and the live setup. They have not yet been tried on a brand-new project (to confirm).

1. Create a project at supabase.com.
2. Open the SQL Editor. Run the whole of `lib/db/supabase-setup.sql`.
3. In Storage, create two **private** buckets: `island-cleaner-dev` and `island-cleaner`. Limit files to 20 MB and these types: `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/heic`, `image/heif`.
4. In Authentication, edit the "Magic Link" and "Confirm signup" email templates so they show the code: `{{ .Token }}`.
5. Copy the project URL, anon key and service role key into your environment variables.

## Using this in another place

The app already works worldwide: each person picks a country and city. These things are still tied to Mauritius, English or islands.

| What | Where | To change it |
|---|---|---|
| Demo places (Mauritius, Bali) | `artifacts/clean-mauritius/src/demo/data.ts` | Edit the places, pins and example businesses |
| Demo opened from an invite is Mauritius | `src/pages/JoinPage.tsx` | Change the place name |
| Map view before a city is known | `src/lib/geo.ts` (`WORLD_VIEW`) | Change centre and zoom |
| English only, no translation system | All screens, `index.html`, `src/lib/countries.ts`, city search in `artifacts/api-server/src/routes/explore.ts` | Translation needs to be added |
| "Island" in the name, levels and badges | `index.html`, manifest, `src/lib/levels.ts`, `api-server/src/lib/gamification.ts` | Rename. Saved badge rows keep old text until updated |
| Mauritius story and contact address | `src/pages/AboutPage.tsx` | Edit the text |
| Start picture and demo photos | `artifacts/clean-mauritius/public/images/` | Replace the files |
| Old name `clean-mauritius` | Folder, package and live address | Leave it unless you plan a full rename |

**Next:** [CHANGELOG.md](../CHANGELOG.md)
