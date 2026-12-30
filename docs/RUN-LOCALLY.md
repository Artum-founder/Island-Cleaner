# Run it on your own computer

*How to get your own copy running, with your own empty database.*

**This is not an offline app.** The code runs on your computer, but accounts, data and photos live in your own [Supabase](https://supabase.com) project, and maps come from the internet.

You never get the live app's data or keys. You create the same empty tables yourself. See [DATABASE.md](DATABASE.md).

## What you need

- **Linux** on an Intel or AMD processor. On Windows, try Ubuntu in [WSL2](https://learn.microsoft.com/windows/wsl/install) (not tested yet). macOS does not work yet: see [known issues](../ROADMAP.md#known-issues). Or use Replit.
- [Node.js 24](https://nodejs.org), [pnpm 10](https://pnpm.io/installation) and Git.

## 1. Get the code

```bash
git clone https://github.com/Artum-founder/Island-Cleaner.git
cd Island-Cleaner
pnpm install --frozen-lockfile
```

## 2. Quick look: the demo, no database

```bash
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/clean-mauritius run dev
```

Open http://localhost:5173 and choose the demo. It uses made-up data that stays in your browser. For real accounts, stop it (Ctrl+C) and carry on.

## 3. Create your database

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste all of [`lib/db/supabase-setup.sql`](../lib/db/supabase-setup.sql) and run it. This creates the tables, empty.
3. Open **Storage** and create two **private** buckets: `island-cleaner-dev` and `island-cleaner`. Limit files to 20 MB and these types: `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/heic`, `image/heif`.

On your computer the app uses `island_cleaner_dev` and the `island-cleaner-dev` bucket.

## 4. Set up sign-in emails

People sign in with a code sent by email.

1. Add your own email sender under Supabase's [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) settings. New free projects cannot change the email text without one, and the standard text has a link, not a code.
2. In **Authentication**, edit the "Magic Link" and "Confirm signup" templates so they include `{{ .Token }}`.

## 5. Start the API (first terminal)

Copy your project URL and keys from Supabase (**Settings → API Keys**).

```bash
export SUPABASE_URL="https://YOUR-PROJECT.supabase.co"
export NEXT_PUBLIC_SUPABASE_ANON_KEY="your publishable (or anon) key"
export SUPABASE_SERVICE_ROLE_KEY="your secret (or service_role) key"
export SUPERADMIN_EMAIL="you@example.com"
PORT=8080 pnpm --filter @workspace/api-server run dev
```

The variable names still say "anon" and "service role". Supabase's newer publishable and secret keys go in the same places.

**Keep the secret key private.** It gives full access to your Supabase project. Never put it in the code or on GitHub.

## 6. Start the web app (second terminal)

```bash
API_PROXY=http://localhost:8080 PORT=5173 BASE_PATH=/ pnpm --filter @workspace/clean-mauritius run dev
```

Open http://localhost:5173. Sign in with the `SUPERADMIN_EMAIL` address to get the admin page.

## If something fails

| What you see | Check |
|---|---|
| `SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set` | Set the variables in the same terminal as the API |
| `Failed to seed achievements` | The setup file was run, and the URL and secret key are from the same project |
| No code arrives, or the email has only a link | Step 4 |
| Sign-in or saving fails, but the page loads | The API is running, and the web app was started with `API_PROXY` |
| Photo upload fails | The bucket names in step 3 |

**Next:** [DATABASE.md](DATABASE.md)
