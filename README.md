# Island Cleaner

*This page is the front door: what the project is, how to run it, and where to go next.*

A free web app for picking up trash together: pin trash on a map, clean it up, confirm each other's work and trade the points for partner rewards. It started in Mauritius and works anywhere in the world.

![The Island Cleaner start screen](docs/images/home.jpg)

**Live app:** https://clean-mauritius.replit.app

## What works now

| Works now | In progress | Ideas |
|---|---|---|
| Public trash map, without an account | Using your location on iPhone: needs a check on a real phone | More languages |
| Report with photo and pin | Pasting Google or Apple Maps links: needs a check with links from a phone | A shared role system with other apps |
| Cleanups confirmed by 3 people | | Moving into another app |
| Points, levels, badges, rankings, teams | | |
| Organisations, rewards, QR invite codes | | |
| Demo mode and admin page | | |

Details: [ROADMAP.md](ROADMAP.md).

## Run it

You need Node.js 24, pnpm 10 and Linux (or Replit). **A normal Mac or Windows install does not work yet**: see [ROADMAP.md](ROADMAP.md#known-issues).

You also need **your own** free Supabase project for test data. Never ask for the live project's service role key.

1. Get the code and install.
   ```bash
   git clone https://github.com/Artum-founder/Island-Cleaner.git
   cd Island-Cleaner
   pnpm install --frozen-lockfile
   ```
2. Set up your Supabase project: follow [Set up your own Supabase project](docs/ARCHITECTURE.md#set-up-your-own-supabase-project).
3. Set the environment variables (in Replit: the Secrets tool).
   ```bash
   export SUPABASE_URL="https://YOUR-PROJECT.supabase.co"
   export NEXT_PUBLIC_SUPABASE_ANON_KEY="your anon key"
   export SUPABASE_SERVICE_ROLE_KEY="your service role key"
   export SUPERADMIN_EMAIL="you@example.com"
   ```
4. Start the API in one terminal.
   ```bash
   PORT=8080 pnpm --filter @workspace/api-server run dev
   ```
5. Start the web app in a second terminal.
   ```bash
   PORT=5173 BASE_PATH=/ pnpm --filter @workspace/clean-mauritius run dev
   ```
6. Check the API: `curl http://localhost:8080/api/healthz`

The web app expects the API at `/api` on the same address. Replit does this for you. Outside Replit, put a proxy in front that sends `/api` to port 8080 and everything else to port 5173. Without it, the signed-in app does not work.

## Main folders

| Folder | What is in it |
|---|---|
| `artifacts/clean-mauritius/` | The web app (React) |
| `artifacts/api-server/` | The API (Express) |
| `artifacts/mockup-sandbox/` | A tool for previewing design ideas. Not part of the app |
| `lib/api-spec/` | The API description that the client code is generated from |
| `lib/db/` | The database tables and setup script |
| `lib/` (other folders) | Generated API code and shared browser helpers |
| `docs/` | Manuals and contribution notes |

## Where do you want to go?

| I want to | Read |
|---|---|
| Understand every screen and rule | [docs/GUIDE.md](docs/GUIDE.md) |
| Understand how it is built | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| See what changed | [CHANGELOG.md](CHANGELOG.md) |
| Find something to work on | [ROADMAP.md](ROADMAP.md) |
| Join and send changes | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Work as an AI agent | [AGENTS.md](AGENTS.md) |
| Read or write contribution notes | [docs/contributions/](docs/contributions/README.md) |
| Read the old March 2026 audit (out of date) | [AUDIT.md](AUDIT.md) |

Licence: [GNU AGPL, version 3](LICENSE). Run your own version if you like, and share your code.

**Next:** [docs/GUIDE.md](docs/GUIDE.md)
