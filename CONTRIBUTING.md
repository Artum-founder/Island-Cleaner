# Contributing

*This explains how to join and how to send changes.*

You are free to explore, make a branch or a fork, and build your own version.

## The path

1. **Get a copy.** Clone the project, or fork it. Ask the owner for access if you cannot see it.
2. **Create a branch** from `master`.
3. **Build.** Set up as in [README.md](README.md#run-it).
4. **Check.** `pnpm run typecheck`, then try your change in the app.
5. **Describe it.** Add an entry to [CHANGELOG.md](CHANGELOG.md). For larger work, add a [contribution note](docs/contributions/README.md).
6. **Open a pull request** to `master`.

## Branch names

| Start with | For |
|---|---|
| `feature/` | Something new |
| `fix/` | A repair |
| `docs/` | Documents only |
| `experiment/` | Trying an idea |

Experiments are welcome, even if they are never merged.

## Rules

- `master` stays stable. Changes reach it through pull requests.
- Do not force-push or rewrite shared history.
- Never commit keys, passwords, `.env` files or personal data.
- Use your own test Supabase project. Never ask for the live service role key.
- Do not promote coffee. Call rewards "discounts or products from partner businesses".

## Licence

The code is under the [MIT licence](LICENSE). You may reuse it, also commercially, if you keep the licence notice.

**Next:** [AGENTS.md](AGENTS.md)
