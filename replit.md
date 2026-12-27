# Island Cleaner — Gamified Trash Cleanup App

## Overview

A gamified mobile-first PWA for tracking and cleaning trash worldwide (born in Mauritius; folder names still say clean-mauritius). Users report trash spots with photos and GPS, clean them up, earn XP and badges, and compete on leaderboards. Includes full demo mode (no account needed) and is designed for government presentation and QR poster campaigns.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: Shared "Supabase" Supabase project (service role key over HTTPS) + Drizzle query builder
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (ESM bundle)
- **Auth**: Supabase (Supabase Auth) emailed codes on `/signin`; the browser gets the code from Supabase, the API turns the result into its own cookie session
- **Storage**: private Supabase Storage buckets in Supabase (`island-cleaner`, `island-cleaner-dev`), served through `/api/storage`
- **Frontend**: React + Vite, Tailwind CSS, shadcn/ui, Wouter routing
- **Map**: react-leaflet + OpenStreetMap (tile.openstreetmap.org, no API key)
- **Animation**: Framer Motion

## Structure

```text
artifacts/
├── api-server/         # Express 5 API server (port $PORT via esbuild)
└── clean-mauritius/    # React + Vite web app (mobile-first PWA)
lib/
├── api-spec/           # OpenAPI spec + Orval codegen config
├── api-client-react/   # Generated React Query hooks (from Orval)
├── api-zod/            # Generated Zod schemas from OpenAPI
├── db/                 # Drizzle ORM schema + DB connection
├── replit-auth-web/    # Browser auth hook (useAuth)
└── object-storage-web/ # File upload utilities
scripts/                # Utility scripts
```

## Features

### Demo Mode (no account required)
- "Try it first" asks for Mauritius or Bali; the demo banner switches between them
- Runs the same screens as the real app: `src/demo/backend.ts` answers `/api` calls in the browser from `src/demo/data.ts` (sessionStorage; bump the key in backend.ts when seed data changes). A new endpoint the demo should support needs a case there
- Don't add demo-only UI branches to pages
- Example businesses, people and photos are made up

### Gamification
- XP: +25 report, +50/150/300 cleanup (low/medium/high), ×2 first-cleaner bonus
- Level formula: `floor(1 + sqrt(xp / 100))`
- 10 achievements seeded on server startup via `ensureAchievementsExist()`
- Daily streak tracking via `lastActivityAt` column on users table
- Community verification: 3 upvotes = cleanup confirmed; XP awarded then
- `isFirstCleaner` column on cleanup_reports for 2× XP tracking

### Map
- The map and pin details are public without an account; acting on a pin asks people to join
- `components/Guide.tsx` holds the how-it-works and public/private guide (first sign-in, and Profile). Update it when what is visible to whom changes
- Interactive Leaflet map centered on Mauritius (−20.25, 57.55)
- Color-coded pins: red (high), amber (medium), green (low/cleaned)
- Demo spots shown with dashed markers
- Filter: All / Needs Cleaning / Cleaned
- Tap pin → popup with XP reward + "Clean This Up!" CTA

### Trash Reporting
- GPS auto-capture via `navigator.geolocation`
- Photo upload via signed Supabase Storage URLs
- Severity: low / medium / high
- +25 XP immediately on report submission

### Cleanup & Verification
- Submit after-photo for cleanup claim
- VerifyPage (/verify): feed of pending cleanups with vote buttons
- 3 upvotes = verified; XP awarded to cleaner (2× if first)
- +10 XP to voter on verification

### Social
- Public user profiles
- Teams/schools with group leaderboards
- Join / leave teams
- My Team tab shows "You are not on a team yet" if no team

## Organisations & Rewards
- Organisations (`partners`) apply at /partner and stay `pending` until a platform admin approves them at /admin
- Admins = verified emails in `SUPERADMIN_EMAIL`; all checks go through `api-server/src/lib/admin.ts` so a Supabase ecosystem role system can replace it
- Referral QR opens /join/:code; referral counts only at first sign-up. Membership needs the org admin's approval
- Points balance = `xp - users.points_spent`; XP itself never drops when redeeming
- Anti-farming: 5 rewarded reports per 24h, uploaded photo required and single-use, one pending cleanup per spot
- City search proxies OpenStreetMap Nominatim: search on submit only (their policy forbids autocomplete)
- Admins can delete any report (photos included); people can only delete their own open one
- Report location can be pasted from Google/Apple Maps (`lib/map-links.ts`); the server only follows short links, to those two sites
- `lib/api-spec/openapi.yaml` is the only source for generated clients; never hand-edit generated files

## Database Schema

The user chose API keys (no database password), with no database password.
- Schemas: `island_cleaner` (published) and `island_cleaner_dev` (preview). Never touch other schemas.
- `lib/db/src/index.ts` sends each Drizzle query to `public.island_cleaner[_dev]_sql`, callable only by the service role and limited to its own schema.
- No `db.transaction()`: all-or-nothing writes must be one SQL statement.
- Setup lives in `lib/db/supabase-setup.sql`, run by the user in the Supabase SQL Editor. Schema changes need both the Drizzle schema and new SQL for both schemas; `drizzle-kit push` does not reach Supabase.
- The old Replit database is no longer used by the app.

### Tables
- `sessions` — login sessions (required)
- `users` — id (Supabase Auth user id), username, displayName, xp, level, streakDays, teamId, homeLat, homeLng, lastActivityAt
- `achievements` — Badge definitions (seeded on startup)
- `user_achievements` — User-earned badges (unique constraint on userId+achievementId)
- `trash_spots` — GPS + photos + severity + xpReward + status
- `trash_spot_votes` — Unique per userId+spotId
- `cleanup_reports` — After-photo cleanup submissions + `isFirstCleaner` boolean
- `cleanup_votes` — Unique per userId+reportId
- `teams` — Groups/schools

## API Routes

```
GET  /api/auth/user                       Current auth state
GET  /api/users/me                        Current user profile (createdAt → new Date())
PATCH /api/users/me                       Update username/displayName/homeLat/homeLng
GET  /api/users/me/achievements           User badges
GET  /api/users/:id                       Public user profile
GET  /api/trash-spots                     List spots
POST /api/trash-spots                     Report new spot (+25 XP)
GET  /api/trash-spots/:id                 Spot detail
POST /api/trash-spots/:id/vote            Vote on spot (unique constraint)
POST /api/cleanups                        Submit cleanup report
GET  /api/cleanups/pending                Cleanups awaiting verification (VerifyPage)
POST /api/cleanups/:id/verify             Vote to verify cleanup (+10 XP to voter)
GET  /api/leaderboard                     ?type=global or ?type=team&teamId=X
GET  /api/teams                           List teams
POST /api/teams                           Create team
POST /api/teams/:id/join                  Join team
POST /api/teams/:id/leave                 Leave team
POST /api/storage/uploads/request-url     Signed photo upload URL
```

## Key Bug Fixes (all resolved)

1. `ensureAchievementsExist()` called on server startup — "Achievements seeded" in logs
2. Streak tracking: increments daily, resets if gap > 1 day
3. First-cleaner 2× XP: stored via `isFirstCleaner` column, applied on verify
4. `xpAwarded` uses `spot.xpReward` (not hardcoded 150)
5. XP toast on report: "+25 XP" (not "+50 XP")
6. Duplicate votes prevented with unique DB indexes
7. `homeLat`/`homeLng`/`lastActivityAt` on users, `isFirstCleaner` on cleanup_reports
8. Profile `createdAt` Zod 500 error fixed: `new Date(user.created_at)` before parse
9. Demo mode: full session-only data with DemoContext + sessionStorage
10. Team leaderboard: passes `profile.teamId` from fetched profile
11. Verify tab: VerifyPage built with before/after photos + vote buttons

## Profile Query Guard Pattern

All protected queries use the enabled guard to prevent race conditions:
```tsx
useGetMyProfile({ query: { enabled: isAuthenticated && !isLoading && !isDemoMode } } as any)
```

## E2E Tests

All tests pass (validated via Playwright subagent):
- Landing page hero, CTAs, sections
- Demo mode entry → map → profile → leaderboard → report → verify → mobile
- Real user sign-in is by emailed code, so automated browser tests cannot complete it

## UX Architecture (Mobile-First)

### Layout
- The document never scrolls (body is fixed); every screen scrolls inside its own `h-full overflow-y-auto` container
- Container: `h-[100dvh] overflow-hidden` — no page-level bounce
- Mobile bottom nav: inline flex child (NOT `position:fixed`) so it never overlaps content
- Each scrollable page: `h-full overflow-y-auto overscroll-contain` on its outer div
- Map page: `h-full overflow-hidden` — fills container without scrolling
- Content area: `absolute inset-0` inside a `relative overflow-hidden` main tag
- Pages: ProfilePage, ReportPage, LeaderboardPage, TeamsPage, VerifyPage, CleanupPage, AboutPage all use scroll wrappers

### Geolocation
- `hooks/useGeolocation.ts`: states = idle / requesting / granted / denied / unavailable
- Auto-requests on mount in ReportPage
- Clear messaging per state with "Try Again" on denial
- Falls back to Mauritius center if GPS unavailable

### Report flow
- Mini Leaflet map embedded in the form with a draggable + tap-to-place green pin marker
- GPS grants → pin flies to user location
- User can drag pin or tap map to adjust before submitting
- "Reset to my location" button when GPS is available

### Profile
- Communities & Groups section (real users: shows team + View/Browse links)
- Demo: shows "No team yet" + Register CTA
- Both users: Achievement Gallery, Settings (Home Spot + Display Name)

## Running Locally

```bash
pnpm install
pnpm --filter @workspace/api-server run dev    # API on $PORT (8080)
pnpm --filter @workspace/clean-mauritius run dev  # Frontend on $PORT
```

## User preferences

- Do not promote coffee. Rewards are described as discounts or products from partner businesses, in playful, distinctive wording.
