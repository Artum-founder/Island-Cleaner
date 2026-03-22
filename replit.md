# Clean Mauritius — Gamified Trash Cleanup App

## Overview

A gamified web application for tracking and cleaning trash across Mauritius island. Users report trash spots with photos and GPS, clean them up, earn XP and badges, and compete on leaderboards.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (ESM bundle)
- **Auth**: Replit Auth (OpenID Connect with PKCE)
- **Storage**: Google Cloud Storage (via Replit Object Storage)
- **Frontend**: React + Vite, Tailwind CSS, shadcn/ui
- **Map**: react-leaflet + OpenStreetMap (free, no API key)

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server
│   └── clean-mauritius/    # React + Vite web app (mobile-first PWA)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   ├── replit-auth-web/    # Browser auth hook (useAuth)
│   └── object-storage-web/ # File upload utilities
└── scripts/                # Utility scripts
```

## Features

### Gamification
- XP system: +25 XP for reporting, +50-300 XP for cleanups based on severity
- Level progression: Level = 1 + sqrt(XP/100)
- 10 achievements/badges (First Responder, City Guardian, Island Hero, etc.)
- Daily streaks
- Global and team leaderboards

### Map
- Interactive Leaflet map of Mauritius
- Color-coded pins: red (high severity), orange (medium), green (cleaned)
- Tap pin to see details, before photo, XP reward, distance
- Filter by status

### Trash Reporting
- GPS auto-capture via browser geolocation
- Photo upload via presigned GCS URLs
- Severity levels: low/medium/high
- Community vote confirmation system

### Cleanup & Verification
- Submit after-photo for cleanup
- Community upvote verification (3 votes = verified)
- XP awarded on verification (2x bonus for first cleaner)

### Social
- Public user profiles
- Teams/schools with group leaderboards
- Join/leave teams

## Database Schema

### Tables
- `sessions` — Replit Auth sessions (required)
- `users` — User profiles with XP, level, streak, team
- `achievements` — Badge definitions
- `user_achievements` — User-earned badges
- `trash_spots` — GPS-tagged trash locations with photos
- `trash_spot_votes` — Community confirmations
- `cleanup_reports` — After-photo cleanup submissions
- `cleanup_votes` — Community cleanup verifications
- `teams` — Groups/schools

## API Routes

- `GET /api/auth/user` — Current user auth state
- `GET /api/users/me` — Current user profile with XP/level
- `PATCH /api/users/me` — Update username/display name
- `GET /api/users/me/achievements` — User badges
- `GET /api/trash-spots` — List spots (filterable by bounds/status)
- `POST /api/trash-spots` — Report new trash spot
- `GET /api/trash-spots/:id` — Spot detail with cleanups
- `POST /api/trash-spots/:id/vote` — Confirm/dispute a spot
- `POST /api/cleanups` — Submit cleanup report
- `POST /api/cleanups/:id/verify` — Vote to verify cleanup
- `GET /api/leaderboard` — Global or team leaderboard
- `GET /api/teams` — List teams
- `POST /api/teams` — Create team
- `POST /api/teams/:id/join` — Join team
- `POST /api/teams/:id/leave` — Leave team
- `POST /api/storage/uploads/request-url` — Get presigned upload URL

## Gamification Logic

XP per action:
- Report trash: +25 XP
- Cleanup verified (low): +50 XP
- Cleanup verified (medium): +150 XP
- Cleanup verified (high): +300 XP
- First cleaner bonus: 2x XP
- Achievement unlocks: 100–2000 XP depending on achievement
