# Island Cleaner

> **Got a better name?** "Island Cleaner" is not set in stone. [Throw your idea at us](https://github.com/Artum-founder/Island-Cleaner/issues/new?title=Name%20idea%3A%20), the sillier the better. 👂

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

You can run your own copy with your own empty database. It needs Linux (or Replit), Node.js 24, pnpm 10 and a free Supabase project. **A normal Mac or Windows install does not work yet.**

- **[Run it on your own computer](docs/RUN-LOCALLY.md)**, step by step. There is also a demo that needs no database.
- **[Database](docs/DATABASE.md)**: the tables and how they connect.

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
| Run my own copy | [docs/RUN-LOCALLY.md](docs/RUN-LOCALLY.md) |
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
