# Guide

*This is the full manual: every screen, every rule, and the files behind them.*

Island Cleaner has one loop: **report** trash, **clean** it, **confirm** it, **use** the points.

Short paths below: `web/` means `artifacts/clean-mauritius/src/`, `api/` means `artifacts/api-server/src/`.

## Screens

| Screen | Address | Who can open it | What it does | Files |
|---|---|---|---|---|
| Start | `/` | Anyone | Explains the app. Join, sign in, try the demo, see the map | `web/pages/Home.tsx` |
| Sign in | `/signin` | Anyone | Emails a code. Type it in. No password | `web/pages/SignInPage.tsx`, `api/routes/auth.ts` |
| Welcome | `/welcome` | New accounts | Name, country and city, and who you clean with | `web/pages/WelcomePage.tsx`, `api/routes/users.ts` |
| Map | `/map` | Anyone | Trash pins and partners. Tap a pin for details | `web/pages/MapPage.tsx`, `web/components/SpotDetailSheet.tsx` |
| Report | `/report` | Signed in or demo | Photo, how bad, pin, optional title and details | `web/pages/ReportPage.tsx`, `api/routes/trashSpots.ts` |
| Clean up | `/cleanup/:spotId` | Signed in or demo | Send an after photo | `web/pages/CleanupPage.tsx`, `api/routes/cleanups.ts` |
| Verify | `/verify` | Signed in or demo | Compare before and after photos, confirm or dispute | `web/pages/VerifyPage.tsx` |
| Rankings | `/leaderboard` | Signed in or demo | Top 50: world, my country, my city, my team | `web/pages/LeaderboardPage.tsx`, `api/routes/leaderboard.ts` |
| Teams | `/teams` | Signed in or demo | Start, join or leave a team | `web/pages/TeamsPage.tsx`, `api/routes/teams.ts` |
| Rewards | `/rewards` | Signed in or demo | Trade points for a code | `web/pages/RewardsPage.tsx`, `api/routes/rewards.ts` |
| Profile | `/profile` | Signed in or demo | Name, photo, city, home spot, badges, sharing, sign out | `web/pages/ProfilePage.tsx` |
| My organisation | `/partner` | Signed in or demo | Register, QR code and poster, rewards, members | `web/pages/PartnerPage.tsx`, `api/routes/partners.ts` |
| Invite | `/join/:code` | Anyone | The page a QR code opens | `web/pages/JoinPage.tsx` |
| For organisations | `/environment` | Anyone | Live numbers, urgent open spots, partner list | `web/pages/EnvironmentPage.tsx` |
| Help build | `/build` | Anyone | Why the project exists, ways to help, GitHub link | `web/pages/BuildPage.tsx` |
| About | `/about` | Anyone | Story and how it works | `web/pages/AboutPage.tsx` |
| Admin | `/admin` | Admins | Approve organisations, see people, remove reports | `web/pages/AdminPage.tsx`, `api/routes/admin.ts` |

## Game rules

The server decides these: `api/lib/gamification.ts`, `api/routes/trashSpots.ts`, `api/routes/cleanups.ts`.

### How you earn XP

| Action | XP | Limit |
|---|---|---|
| Report trash | 25 | First 5 reports in 24 hours. Each needs a new photo |
| Confirm someone's pin | 5 | Once per pin, not your own |
| Confirm someone's cleanup | 10 | Once per cleanup, not your own |
| Your cleanup is confirmed by 3 people | 100, 300 or 600 | By priority: low, medium, high |
| Earn a badge | 100 to 2000 | Once per badge |

A spot is worth 50, 150 or 300 XP. A "first cleaner" bonus doubles it. Today every confirmed cleanup gets the bonus: see [known issues](../ROADMAP.md#known-issues).

### Cleanup states

1. A pin is **open**.
2. Someone sends an after photo. The pin is **waiting**. Only one cleanup can wait at a time.
3. Three confirmations make it **cleaned**. Three disputes reject it and the pin is open again.

### Points, levels, streaks

- **Points:** every XP is also a point. Spending points never lowers XP or level.
- **Level:** `1 + √(XP / 100)`, rounded down.
- **Level names:** Island Newcomer (1), Beach Ranger (3), Coastline Guardian (6), Reef Champion (10), Island Hero (20), Island Legend (30).
- **Day streak:** counts days of activity in a row. It has a known fault.

<details>
<summary>All badges</summary>

| Badge | For | XP |
|---|---|---|
| First Responder | 1 report | 100 |
| Clean Start | 1 cleanup | 150 |
| Keep It Clean | 5 cleanups | 200 |
| City Guardian | 20 cleanups | 500 |
| Island Hero | 100 cleanups | 2000 |
| Spotter Elite | 10 reports | 250 |
| Rising Guardian | Level 5 | 100 |
| Eco Champion | Level 10 | 300 |
| Island Legend | Level 20 | 1000 |
| Week Warrior | 7-day streak | 350 |

</details>

## Map and location

- The map uses OpenStreetMap. The pin window links to Google Maps and Apple Maps.
- The report screen asks the phone for its location. A blocked phone cannot be asked again, so the app shows the settings steps (`web/lib/location-help.ts`).
- A location can be pasted instead: coordinates, a Plus Code, or a Google or Apple Maps link (`web/lib/map-links.ts`, `web/lib/map-codes.ts`, `api/lib/mapLinks.ts`).
- You can always tap the map or drag the pin.

## Organisations and rewards

1. Someone registers an organisation: food and drink, business, school, environmental organisation, trash collector, recycling company, local government or other.
2. An admin checks it and approves or rejects it.
3. The organisation gets a QR code, a poster and an invite link.
4. It adds rewards. The lowest cost is 10 points.
5. A person redeems a reward and gets a 6-character code.
6. The organisation types in the code to mark it used.

- An invite counts once, at first sign-up.
- Joining a school or organisation needs its approval.

## Demo mode

- "Try it first" offers Mauritius or Bali.
- It uses the same screens. Data is made up and stays in the browser tab.
- Files: `web/demo/data.ts`, `web/demo/backend.ts`.

## What is public and private

The app explains this to people in `web/components/Guide.tsx`. Update it when visibility changes.

| Public, even without an account | Private |
|---|---|
| Pins, photos, exact location, title, details | Email: you and the admin |
| Cleanup photos with the cleaner's name and picture | Home spot: you |
| Nickname, picture, XP, level, cleanups, team | Reward codes: you and the business |

An owner can delete their own open report. An admin can delete any report, with its photos.

**Next:** [ARCHITECTURE.md](ARCHITECTURE.md)
