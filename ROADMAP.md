# Roadmap

*This lists what is broken, unfinished or open, so you can pick something.*

Nothing here is promised. **Good first task** means small and safe to try.

## Known issues

| Issue | Details | Good first task |
|---|---|---|
| Does not install on a normal Mac or Windows | `pnpm-workspace.yaml` leaves out their build tools. Ask before changing | No |
| No automated tests | There are no test files in the project | Yes: tests for `lib/map-links.ts` and `lib/map-codes.ts` |
| "First cleaner" bonus is always given | `api-server/src/routes/cleanups.ts` marks every cleanup as first. The owner must decide the rule | No |
| Day streak can stay stuck | It compares 24-hour blocks since the last action, not calendar days. Daily activity under 24 hours apart never adds a day (`api-server/src/lib/gamification.ts`) | Yes |
| Unused packages in the API | `@google-cloud/storage`, `google-auth-library`, `openid-client` are listed but not imported | Yes |
| Large first download | The web app builds to one file of about 880 KB (275 KB compressed) | No |

## Unfinished

| What | State | Good first task |
|---|---|---|
| Location on a real iPhone | Changed, not yet confirmed on a phone | Yes: test and report |
| Maps links copied from phones | Tested with full links and two well-known places. Short links not tested | Yes: test and report |
| Setup on a new Supabase project | Steps written, not yet tried | Yes: try them and fix the steps |
| Running outside Replit | Needs an `/api` proxy. None is included | Yes |
| About page contact address | To confirm that it receives mail | No |
| Licence | Not chosen. `package.json` says "MIT" but there is no licence file. To confirm | No |

## Open ideas

- Move Island Cleaner into another app in the same Supabase project, or keep it on its own.
- Replace the admin email list with a shared role system (noted in `api-server/src/lib/admin.ts`).
- The unmerged branch `app-understanding` has one commit about moving to Vercel. To confirm whether it is still wanted.
- The [March audit](AUDIT.md) holds older ideas. Check each against the current app before using it.

## Suggestions

These are the documentation author's own suggestions.

- Add a proxy setting to the web app's development server, so it runs outside Replit.
- Run the type check automatically on every pull request.
- Set up a shared test Supabase project for contributors, separate from the live one.

**Next:** [CONTRIBUTING.md](CONTRIBUTING.md)
