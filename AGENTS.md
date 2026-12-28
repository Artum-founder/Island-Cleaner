# Instructions for AI agents

*This is the starting point for any AI agent or tool working on the project.*

Agents and AI tools are welcome here.

## Read in this order

1. [README.md](README.md)
2. [docs/GUIDE.md](docs/GUIDE.md)
3. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
4. [ROADMAP.md](ROADMAP.md)
5. Notes in [docs/contributions/](docs/contributions/README.md) for the area you will touch

## Commands

| Task | Command |
|---|---|
| Install | `pnpm install --frozen-lockfile` |
| Run the API | `PORT=8080 pnpm --filter @workspace/api-server run dev` |
| Run the web app | `PORT=5173 BASE_PATH=/ pnpm --filter @workspace/clean-mauritius run dev` |
| Type check (the only check) | `pnpm run typecheck` |
| Build | `PORT=5173 BASE_PATH=/ pnpm run build` |
| Regenerate API code | `pnpm --filter @workspace/api-spec run codegen` |
| Tests | None yet |

In Replit, use the configured workflows instead of the run commands.

## Code conventions

- TypeScript everywhere. Use pnpm only.
- API changes start in `lib/api-spec/openapi.yaml`, then codegen.
- Routes live in `artifacts/api-server/src/routes/`. Validate input with the schemas in `@workspace/api-zod`.
- No `db.transaction()`. Put all-or-nothing writes in one SQL statement.
- A new endpoint the demo needs also gets a case in `artifacts/clean-mauritius/src/demo/backend.ts`. No demo-only branches in pages.
- Mobile first. The page itself never scrolls: each screen uses `h-full overflow-y-auto`.
- Form fields use at least 16px text, so iPhones do not zoom.
- If what people can see changes, update `components/Guide.tsx`.
- Use plain words in the app. Do not promote coffee.

## Ask before you touch

- The database: `lib/db/` and anything in the Supabase project. Never touch other apps' schemas.
- Sign-in, admin checks and who can see what.
- Game rules and point values.
- `.replit`, `artifact.toml`, `pnpm-workspace.yaml`, package versions.
- Moving or renaming code files.
- Git history.

Never hand-edit generated files (`lib/api-zod/src/generated`, `lib/api-client-react/src/generated`, `pnpm-lock.yaml`).

## How to work

1. Work on your own branch (`feature/…`, `fix/…`, `docs/…`, `experiment/…`).
2. Keep changes small.
3. No secrets or personal data in code, documents or commits.
4. Never push straight to `master`.

## What to leave behind

1. A contribution note in `docs/contributions/` for larger work.
2. An entry in [CHANGELOG.md](CHANGELOG.md).

**Next:** [CONTRIBUTING.md](CONTRIBUTING.md)
