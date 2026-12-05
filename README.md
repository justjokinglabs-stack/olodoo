# Olodo Uprising

A party game played on phones. One phone hosts a room, friends join with a 4-character code or a QR code, and a TV can show the stage. The modes are Fake Olodo, Bomb Link, Hivemind, Fib & Flame, Crossfire and the Word and Prompt Juries. Pass & Play works on a single shared phone. Prompts, stems, party packs and game settings are managed in a Payload CMS admin, and an Ops Studio shows live rooms.

The app was generated in Figma Make and is now being taken to production: the website first, then Android and iOS apps (Capacitor) from the same codebase.

**Stack:** Next.js 16 (App Router), React 19, Payload CMS 4.0.0-beta.11, Tailwind CSS v4, TypeScript, Vitest.

**Hosting:** Figma Make today. The move to Vercel + Neon Postgres is decision D-007.

## Current status

See `## Current status` and the latest `## Session log` entry in [docs/CHECKLIST.md](docs/CHECKLIST.md).

## Quick start

You need git and [Volta](https://volta.sh). The project pins Node 24.22.3 and pnpm 10.34.3 (`.mise.toml`), and Volta runs them without changing your global Node:

```sh
volta run --node 24.22.3 npx -y pnpm@10.34.3 install --frozen-lockfile
volta run --node 24.22.3 npx -y pnpm@10.34.3 typecheck
volta run --node 24.22.3 npx -y pnpm@10.34.3 test
```

`typecheck` and `test` are the health check: both must pass before every commit, and CI runs them on every push.

## Local development

Phase 2 code (branch `phase2-hosting-move`, D-040) runs on your own Postgres. `main` still runs only inside Figma Make until that branch is merged.

You need a Postgres database. Pick one:

- **Neon `dev` branch** (what this machine uses today): install the [Neon CLI](https://neon.com/docs/cli/install), sign in with the project's account (ACCOUNTS.md "Neon Postgres"), then run `neon checkout dev --profile olodo`. It writes the `dev` branch's `DATABASE_URL` and `DATABASE_URL_UNPOOLED` into `.env.local`. Never point local work at the `main` branch, which is production.
- **Docker** (once Docker Desktop is installed): `docker compose up -d` starts Postgres 18 on port 5432. Copy `.env.example` to `.env` and set both database URLs to `postgres://olodo:olodo@localhost:5432/olodo`. If `.env.local` exists, it overrides `.env`, so remove its database lines.

Then, with `V="volta run --node 24.22.3 npx -y pnpm@10.34.3"`:

1. Add `PAYLOAD_SECRET` to your env file: any random value of 32 bytes or more, such as the output of `openssl rand -hex 32`. Keep it out of git.
2. `$V payload migrate` applies `src/migrations/`.
3. `$V dev` serves the app on http://localhost:3000. The first visit to `/admin` asks you to create the first admin.
4. `$V build` makes a production build.

Leave `BLOB_READ_WRITE_TOKEN` empty locally: uploads then go to the local disk instead of Vercel Blob. After any change to a collection or global, run `$V payload migrate:create <name>` and commit the new files in `src/migrations/`. Production runs `payload migrate` before `build` (P2.07).

## Docs

| File | What it holds |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Target architecture and tech stack |
| [docs/PLAN.md](docs/PLAN.md) | The phased task list, with IDs (`P1.03` ...) and acceptance criteria |
| [docs/CHECKLIST.md](docs/CHECKLIST.md) | Status of every task, current status, session log |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Decision log: `D-0xx` engineering, `G-0xx` game rules |
| [docs/ACCOUNTS.md](docs/ACCOUNTS.md) | Services, accounts and env var names (never values) |
| [docs/AGENT_RULES.md](docs/AGENT_RULES.md) | How agents pick up, do and hand off work |

The repo's `docs/` folder is the source of truth.

## For AI agents

Claude Code and Google Antigravity take turns on this repo. Start at the "Start here" block in [AGENTS.md](AGENTS.md), then follow [docs/AGENT_RULES.md](docs/AGENT_RULES.md).

- Claude Code loads the rules through `CLAUDE.md`, which imports `AGENTS.md`.
- Antigravity loads them through `AGENTS.md` and `.agents/rules/agent-rules.md`.

## Layout

| Path | Holds |
| --- | --- |
| `src/app/(frontend)/` | The game's pages and server actions |
| `src/app/(payload)/` | Payload admin and API routes (managed by Payload, do not edit) |
| `src/components/` | Player screens, TV stage, Ops Studio |
| `src/lib/roomEngine.ts` | Linked Party room rules, with tests in `roomEngine.test.ts` |
| `src/collections/`, `src/globals/` | Payload schema: prompts, stems, party packs, rooms, game settings |
| `.figma/make/` | Figma Make lifecycle scripts (keep them executable) |

The repository is private. Keep it private: seed files may hold the games' secret answers.
