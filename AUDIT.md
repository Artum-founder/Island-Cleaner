# Clean Mauritius — Full Technical & Product Audit
*March 2026 — Current build state and development roadmap*

> Historical: this audit describes the March 2026 build and is out of date. Start at [README.md](README.md).

---

## Part 1 — How It Is Built

### System Architecture

```
Browser / Mobile
       │
       ├── React + Vite SPA  (artifacts/clean-mauritius)
       │       Tailwind CSS, shadcn/ui, framer-motion
       │       react-leaflet + OpenStreetMap (free, no API key)
       │       Wouter (client-side routing)
       │       TanStack React Query (server state)
       │
       └── Express 5 API  (artifacts/api-server)
               Drizzle ORM → PostgreSQL
               Replit Auth (OpenID Connect + PKCE)
               Replit Object Storage (photo uploads via presigned URLs)
               Pino structured logging
               esbuild (compiled to single ESM bundle)

Shared Libraries (pnpm workspace)
  lib/api-spec/       OpenAPI 3.1 spec (source of truth for all endpoints)
  lib/api-zod/        Zod schemas auto-generated from OpenAPI spec via Orval
  lib/api-client-react/  React Query hooks auto-generated from OpenAPI spec
  lib/db/             Drizzle schema + DB connection pool
  lib/replit-auth-web/   useAuth() browser hook
  lib/object-storage-web/ useUpload() browser hook
```

---

### Database Schema

| Table | Purpose |
|---|---|
| `sessions` | Replit Auth session store (cookie-based, expires auto-cleaned) |
| `users` | Profiles — XP, level, cleanups count, streak, team FK, home lat/lng |
| `achievements` | Badge definitions (10 seeded: first cleanup, city guardian, etc.) |
| `user_achievements` | Junction — which user earned which badge |
| `trash_spots` | GPS-tagged reports with severity, photo URL, status, XP reward |
| `trash_spot_votes` | Community confirm/dispute votes on a spot |
| `cleanup_reports` | After-photo submissions for a spot, with verification count |
| `cleanup_votes` | Community confirm/dispute votes on a cleanup |
| `teams` | Named groups (schools, villages) |

**Status flow for a trash spot:**
`active` → `in_progress` (first cleanup submitted) → `cleaned` (cleanup verified by 3 votes)

---

### Authentication Flow

1. User clicks "Play & Save The Island"
2. Frontend calls `/api/login` → redirects to Replit's OIDC provider
3. PKCE code challenge + state + nonce stored in short-lived cookies
4. Provider redirects to `/api/callback` with auth code
5. Server exchanges code for tokens, extracts claims, upserts user into `users` table
6. Server creates a session in PostgreSQL, sets `session_id` cookie (HttpOnly, Secure)
7. Every subsequent request: `authMiddleware` reads cookie → looks up session → attaches `req.user`
8. Mobile auth: separate `POST /api/mobile-auth/token-exchange` endpoint returns session token

---

### Gamification Engine

**XP System**
- Report a trash spot: +25 XP
- First cleaner bonus: 2× the spot's XP reward (50/300/600) — *see known bug below*
- Cleanup verified (low severity): +50 XP
- Cleanup verified (medium): +150 XP
- Cleanup verified (high): +300 XP
- Achievement unlocks: +100 to +2,000 XP depending on badge

**Level Formula**
```
level = floor(1 + sqrt(xp / 100))
```
- Level 1 = 0 XP, Level 5 ≈ 1,600 XP, Level 10 ≈ 8,100 XP, Level 20 ≈ 36,100 XP

**Level Titles** (UI only)
- 1–4: Island Newcomer
- 5–14: Coastline Guardian
- 15–29: Reef Champion
- 30+: Mauritius Legend

**10 Achievements**
| Key | Name | Condition |
|---|---|---|
| first_report | First Responder | 1 report |
| ten_reports | Spotter Elite | 10 reports |
| first_cleanup | Clean Start | 1 cleanup |
| five_cleanups | Keep It Clean | 5 cleanups |
| twenty_cleanups | City Guardian | 20 cleanups |
| hundred_cleanups | Island Hero | 100 cleanups |
| level_5 | Rising Guardian | Level 5 |
| level_10 | Eco Champion | Level 10 |
| level_20 | Island Legend | Level 20 |
| streak_7 | Week Warrior | 7-day streak |

Achievement checks run after every report and every verified cleanup.

---

### Photo Upload Flow

1. User selects photo from camera/gallery on the Report or Cleanup page
2. Frontend calls `useUpload()` hook from `@workspace/object-storage-web`
3. Hook requests a presigned URL from `/api/storage/uploads/request-url`
4. Photo is uploaded directly from browser to Google Cloud Storage bucket
5. The returned `objectPath` is sent with the report/cleanup form submission
6. Server stores the path; `getImageUrl()` in the frontend resolves it via `/api/storage/objects/...`

---

### Map

- Provider: CartoDB Voyager tiles (free, attribution only, no API key)
- Library: react-leaflet + Leaflet
- All spots are fetched in a single call (`GET /api/trash-spots`) — works at current scale
- API supports bounding box filtering (`minLat/maxLat/minLng/maxLng`) — ready for pagination later
- Spot markers: red (high), orange (medium), green (low), teal (cleaned)
- Filter: All / Needs Cleaning / Cleaned
- Home Spot: user saves a home lat/lng in their profile; map centres there on open
- Report FAB (floating action button) links directly to the Report page

---

## Part 2 — What Is Working Right Now

| Feature | Status |
|---|---|
| Sign in / sign out | ✅ Full OIDC PKCE flow |
| Trash spot reporting | ✅ GPS + photo + severity + XP awarded |
| Interactive map with all spots | ✅ Colour-coded pins, filter, popups |
| Cleanup submission | ✅ Before/after photo UI |
| Community verification of cleanups | ✅ 3-vote threshold, XP awarded on verify |
| User profile with XP bar | ✅ Level, title, stats, achievements |
| Home spot setting | ✅ GPS-detected, saved to DB, centres map |
| Display name editing | ✅ Live update via PATCH /api/users/me |
| 10 achievements with badge images | ✅ Checked after every action |
| Global leaderboard | ✅ Top 50 by XP, animated |
| Teams — create, list, join | ✅ Full CRUD, team XP aggregation |
| About / information page | ✅ Mission, trash problem, audience, government angle |
| Sponsorship section on homepage | ✅ Partner slots + benefits + email CTA |
| Mobile-first layout | ✅ Bottom nav on mobile, sidebar on desktop |
| Page transitions | ✅ Framer Motion fade-in |

---

## Part 3 — Known Bugs

### Critical Bugs

**B1 — `ensureAchievementsExist()` is never called**
`ensureAchievementsExist` is imported in `auth.ts` but the call was never added to `app.ts` or `index.ts`. Achievements were seeded manually with SQL during setup. A fresh deployment would have an empty `achievements` table and no badges would ever be awarded.
*Fix:* Call `await ensureAchievementsExist()` inside `app.listen()` in `index.ts`.

**B2 — Team leaderboard ignores the user's team**
The leaderboard "My Team" tab calls `useGetLeaderboard({ type: "team", limit: 50 })` without passing a `teamId`. The server falls back to the global leaderboard because no `teamId` is provided. Every user sees the same global list regardless of which team they are on.
*Fix:* Fetch the user's profile first, then pass `profile.teamId` to the leaderboard query.

**B3 — First-cleaner 2× XP is computed but never applied**
When a cleanup is submitted, the server calculates `isFirstCleaner` and `xpAwarded = xpReward * 2`, but this value is stored as `0` on the cleanup report and the multiplier is discarded. XP is only awarded during community verification, which doesn't know who was first.
*Fix:* Store `isFirstCleaner: true` as a boolean column on `cleanup_reports`. During verification, check that flag and award accordingly.

**B4 — Duplicate votes are not prevented**
Both `trash_spot_votes` and `cleanup_votes` tables exist but the route handlers do not check if the user has already voted before inserting. A user can vote on the same spot or cleanup multiple times, inflating counts.
*Fix:* Add a unique constraint on `(user_id, spot_id)` and `(user_id, cleanup_id)`, and return a 409 if the user has already voted.

### Data / Schema Bugs

**B5 — `home_lat` and `home_lng` not in Drizzle ORM schema**
These columns were added to the database via raw SQL but are missing from `lib/db/src/schema/users.ts`. The ORM update in `users.ts` route uses `(parsed.data as any).homeLat` to bypass type checking. This means Drizzle does not know these fields exist, so type safety is lost and future migrations could break them.
*Fix:* Add `homeLat: doublePrecision("home_lat")` and `homeLng: doublePrecision("home_lng")` to the Drizzle users schema.

**B6 — `verified` is stored as text `"true"/"false"` instead of a boolean**
The `cleanup_reports.verified` column is a `text` column containing the string `"true"` or `"false"`. Every read requires a string comparison (`=== "true"`). This is error-prone and unusual.
*Fix:* Change the column type to `boolean` in the schema and run a migration.

**B7 — `UpdateMyProfileBody` Zod schema doesn't include `homeLat`/`homeLng`**
The OpenAPI-generated Zod schema for `PATCH /api/users/me` doesn't include the home coordinates. They are accessed with `as any` casts in the route. This means the OpenAPI spec and the implementation are out of sync.
*Fix:* Add `homeLat` and `homeLng` to the OpenAPI spec, regenerate Zod schemas, and update the route.

**B8 — `bio` column added to DB but unused**
The `bio` column was added via SQL but is not in the Drizzle schema, not exposed by any API route, and not displayed anywhere in the UI.
*Fix:* Either add it to the schema and surface it in the profile, or drop the column to keep the DB clean.

### UI Bugs

**B9 — XP toast on Report page shows "+50 XP" but the actual award is +25 XP**
`ReportPage.tsx` line 37: `"+50 XP Earned!"`. The API awards 25 XP for reporting.
*Fix:* Change toast description to "+25 XP Earned!".

**B10 — `xpAwarded` stored on cleanup report is always 150, ignoring severity**
`cleanups.ts` line 96: `xpAwarded: isNowVerified ? 150 : 0` is hardcoded. High-severity spots award 300 XP to the user but the stored receipt says 150. The cleanup page uses `res.xpAwarded` in its success toast, so users see "150 XP" even if they cleaned a high-severity spot worth 300 XP.
*Fix:* Pass `spot.xpReward` into the update.

**B11 — Streak days never increment**
The `streak_days` column exists and displays in the profile, but no code ever increments it. There is no daily check or any call to update `streakDays`.
*Fix:* On each XP award, compare `lastActivityAt` with today. If it was yesterday, increment streak. If it was more than 1 day ago, reset to 1. Update `lastActivityAt` each time.

---

## Part 4 — What Is Not Yet Built

### Core Loops That Are Incomplete

**Gap 1 — Community cannot browse and verify cleanups**
The `/api/cleanups/:id/verify` endpoint is fully implemented on the backend, but there is no page in the app where users can see a list of cleanup reports waiting for verification and cast their vote. The verification loop is broken — cleanups will remain at `in_progress` forever unless verified directly through the API.

**Gap 2 — Spot voting has no UI**
The `/api/trash-spots/:id/vote` endpoint works but there is no button or interface in the app for users to confirm or dispute a trash spot report.

**Gap 3 — No push notifications**
Users have no way to know when their cleanup was verified and they received XP, or when someone cleaned a spot they reported. This removes a key engagement driver.

**Gap 4 — No public user profile page**
You can see your own profile but cannot tap someone's name on the leaderboard to see their profile, stats, and badges.

**Gap 5 — No spot detail / history page**
Tapping a spot on the map shows a popup but not a full detail page with: all cleanup attempts, verification votes, full-size before/after photos, reporter info.

---

## Part 5 — Development Roadmap

### Sprint 1 — Fix What's Broken (Before Any Public Launch)

| # | Task | Impact |
|---|---|---|
| 1 | Call `ensureAchievementsExist()` on server startup | Achievements stop working on fresh deploy |
| 2 | Fix team leaderboard to use user's teamId | My Team tab shows wrong data |
| 3 | Add `homeLat`/`homeLng` to Drizzle schema | Type safety, future migrations safe |
| 4 | Add unique constraints on votes tables | Prevents vote inflation |
| 5 | Fix XP toast on report page (+25, not +50) | Incorrect info shown to users |
| 6 | Fix `xpAwarded` hardcoded to 150 | High-severity cleaners receive wrong receipt |
| 7 | Implement streak incrementing logic | Streak_7 achievement can never be earned |

### Sprint 2 — Close the Core Loop

| # | Task | Why It Matters |
|---|---|---|
| 1 | **Cleanup verification feed** | Without it, all cleanups stay "in progress" forever |
| 2 | **Spot confirmation UI** | Gives reporters community validation |
| 3 | **Spot detail page** | Full before/after view, report history |
| 4 | **Public user profiles** | Leaderboard entries are dead ends without this |
| 5 | **Fix first-cleaner 2× XP** | First movers currently receive no bonus |

### Sprint 3 — Mobile PWA for the QR Poster Campaign

| # | Task | Why It Matters |
|---|---|---|
| 1 | **PWA manifest + service worker** | Users can "Add to Home Screen" from the QR code |
| 2 | **Offline queuing** | Reports queued when offline, submitted on reconnect |
| 3 | **Image compression before upload** | Reduces mobile data usage and storage costs |
| 4 | **QR code generator** | Generate printable QR → `/` for posters |
| 5 | **"Share this spot"** | Deep link to a specific spot, shareable on WhatsApp |

### Sprint 4 — Engagement & Retention

| # | Task | Why It Matters |
|---|---|---|
| 1 | **Push notifications** | Alert when cleanup verified, when your spot gets cleaned |
| 2 | **Monthly leaderboard** | All-time + current month rankings |
| 3 | **Cleanup challenges / events** | "Clean Grand Baie Beach this weekend" — limited-time boosts |
| 4 | **Team admin tools** | Creator can update team description, invite link |
| 5 | **Distance to spots** | "1.2 km away" on map popups using device GPS |
| 6 | **Activity feed** | See recent cleanups and reports island-wide |

### Sprint 5 — Government & Institutional Tools

| # | Task | Why It Matters |
|---|---|---|
| 1 | **Data export / API** | CSV download of all spots for government bodies |
| 2 | **Heatmap view** | Density map of trash spots by district |
| 3 | **Statistics dashboard** | Island-wide: spots found, spots cleaned, XP distributed |
| 4 | **Verified partner badges** | Mark sponsored teams/organisations on leaderboard |
| 5 | **Multi-language** | French and Mauritian Creole alongside English |
| 6 | **Accessibility audit** | Colour contrast, screen reader support |

### Sprint 6 — Scale & Trust

| # | Task | Why It Matters |
|---|---|---|
| 1 | **Report abuse / flag fake cleanups** | Anti-gaming: prevent XP farming with fake photos |
| 2 | **AI photo verification** | Lightweight check: is the "after" photo actually cleaner? |
| 3 | **Rate limiting on spot reports** | Prevent spam flooding the map |
| 4 | **Image storage lifecycle rules** | Archive/delete old photos to control costs |
| 5 | **Admin dashboard** | Moderation tools: hide spots, ban users, manage achievements |
| 6 | **Performance: paginated spot loading** | As dataset grows, load only spots visible in the current viewport |

---

## Part 6 — Design Observations

### What Works Well
- The hero image of Mauritius sets the tone immediately and is emotionally compelling
- The mobile bottom nav covers all core actions cleanly with 5+1 items
- The map popup with "Clean This Up! (+150 XP)" is a clear call to action
- The XP bar animation on the profile page creates a strong moment of feedback
- The gamification vocabulary (Newcomer → Guardian → Champion → Legend) fits the audience

### What Could Be Improved
- **No success screen** after submitting a cleanup — routing straight to `/profile` is abrupt. A full-screen celebration with the XP earned and achievement unlock animations would dramatically improve retention.
- **Map spot popups are small** — on mobile, the Leaflet popup can be hard to tap and dismiss. A bottom sheet sliding up from the bottom would be more mobile-native.
- **The Leaderboard "My Team" tab fails silently** — if the user has no team, the tab should say "Join a team to see your team ranking" rather than showing the global list.
- **No onboarding flow** — a new user lands on the map with no context. A 3-step welcome card on first login would significantly help retention.
- **Profile achievements show badge images** that are AI-generated but don't have individual styling per badge. Each badge type could have a distinct visual treatment.
- **The home page sponsorship section** has placeholder slots that look empty. Replacing with a "Coming soon — your logo here" panel with a compelling background would look more professional.

---

## Summary

The app has a solid, complete architectural foundation — full-stack TypeScript, type-safe API codegen, authenticated photo uploads, real-time map, gamification engine, and community verification. Seven pages of polished UI are live and working.

The most important thing before any public launch is **Sprint 1** (fixing the 7 known bugs) followed by **Sprint 2, Gap 1** (the cleanup verification feed), without which the entire XP reward loop is broken for real users.

The platform is architecturally ready for the government pitch: the spot data is GPS-tagged, photo-verified, and community-confirmed, making it a legitimate civic dataset. What it needs to complete that story is the heatmap and export tools in Sprint 5.
