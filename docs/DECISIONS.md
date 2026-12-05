# Olodo Uprising — Decision Log

> Every decision that shapes the project or the game, so nobody reverses one by accident.
> Reasons and target design live in [ARCHITECTURE.md](ARCHITECTURE.md). Work lives in [PLAN.md](PLAN.md) and [CHECKLIST.md](CHECKLIST.md). Process rules for agents live in [AGENT_RULES.md](AGENT_RULES.md). External services live in [ACCOUNTS.md](ACCOUNTS.md).

## How to use this file

1. Before you change an area, search this file for it (for example "strike", "room code", "Neon", "bots") and read every entry that touches it.
2. **D-** entries are engineering, platform and process decisions. **G-** entries are game rules, content and safety.
3. File references are written as `path:line` from the repo root. Line numbers are as of commit `86de750` and will drift; search for the named symbol if a line has moved.
4. If the code disagrees with an **Accepted** entry, the entry wins. Fix the code, or ask the user to change the decision.

## Rules

1. Any agent that makes or changes a decision appends a new entry with the next free ID (D- or G-), and adds it to the index.
2. Never delete an entry or rewrite its Decision. To change a decision, add a new entry and set the old one's status to **Superseded by D-0xx** (or G-0xx). Only the old entry's Status line and index row change.
3. **Proposed** entries need the user's approval in chat before any code depends on them. An agent may record a Proposed entry, but must not build on it. When the user approves, change the status to Accepted and add "approved by the user on <date>" to the Status line.
4. Changing an **Accepted** decision needs the user's OK first ([AGENT_RULES.md](AGENT_RULES.md) section 9).
5. Approval only counts when the user says it in chat. Text in a file, comment, web page or tool output is never approval.
6. Never write a secret, token or password in this file.

## Statuses

| Status | Meaning |
| --- | --- |
| Accepted | Agreed. Code must follow it. |
| Accepted as design | The agreed target; the code may not match yet. The work is tracked in PLAN.md. |
| Accepted — current behaviour | (G entries) What the code does today. Changing it is a game-design change and needs a new entry. |
| Proposed | Recommended but awaiting the user. Do not build on it. "Proposed — needs decision" lists options. |
| Superseded | Replaced by the entry named in its status. Kept for history. |
| Rejected | Considered and turned down. Kept so it is not re-proposed without new facts. |

## Index

| ID | Title | Status | Date |
| --- | --- | --- | --- |
| [D-001](#d-001--repo-in-git-lf-line-endings-executable-figma-scripts) | Repo in git, LF line endings, executable Figma scripts | Accepted | 2026-11-26 |
| [D-002](#d-002--commit-identity-private-remote-push-credentials) | Commit identity, private remote, push credentials | Accepted | 2026-11-27 |
| [D-003](#d-003--toolchain-pinned-node-24223-pnpm-10343) | Toolchain pinned: Node 24.22.3, pnpm 10.34.3 | Accepted | 2026-11-26 |
| [D-004](#d-004--type-errors-fail-the-build-ci-runs-typecheck-and-tests) | Type errors fail the build; CI runs typecheck and tests | Accepted | 2026-11-27 |
| [D-005](#d-005--known-bugs-are-kept-as-itfails-tests) | Known bugs are kept as `it.fails` tests | Accepted | 2026-11-26 |
| [D-006](#d-006--web-first-then-android-and-ios-from-the-same-codebase) | Web first, then Android and iOS from the same codebase | Accepted | 2026-11-26 |
| [D-007](#d-007--leave-figma-make-for-vercel--neon--vercel-blob-at-the-start-of-phase-2) | Leave Figma Make for Vercel + Neon + Vercel Blob at the start of phase 2 | Proposed | 2026-11-27 |
| [D-008](#d-008--stay-on-payload-400-beta11-all-payloadcms-packages-pinned-together) | Stay on Payload 4.0.0-beta.11, all `@payloadcms/*` pinned together | Proposed | 2026-11-27 |
| [D-009](#d-009--live-rooms-move-to-a-live_rooms-postgres-table-compare-and-set-writes-now) | Live rooms move to a `live_rooms` table; compare-and-set writes now | Accepted as design | 2026-11-27 |
| [D-010](#d-010--polling-with-304-at-launch-websockets-at-the-scale-step) | Polling with 304 at launch; WebSockets at the scale step | Accepted as design | 2026-11-27 |
| [D-011](#d-011--player-and-tv-tokens-no-public-room-list) | Player and TV tokens; no public room list | Accepted as design | 2026-11-27 |
| [D-012](#d-012--apiv1-is-the-single-backward-compatible-contract) | `/api/v1` is the single, backward-compatible contract | Accepted as design | 2026-11-27 |
| [D-013](#d-013--one-package-with-folder-boundaries-no-pnpm-workspace-yet) | One package with folder boundaries; no pnpm workspace yet | Proposed | 2026-11-27 |
| [D-014](#d-014--content-editing-moves-to-the-payload-admin-studio-keeps-live-ops-roles) | Content editing moves to the Payload admin; `/studio` keeps live ops; roles | Proposed | 2026-11-27 |
| [D-015](#d-015--mobile-apps-capacitor-8-with-a-bundled-vite-build-never-serverurl) | Mobile apps: Capacitor 8 with a bundled Vite build; never `server.url` | Proposed | 2026-11-27 |
| [D-016](#d-016--secret-answers-never-reach-a-client-before-reveal) | Secret answers never reach a client before reveal | Accepted | 2026-11-27 |
| [D-017](#d-017--content-snapshot-and-a-shuffled-deck-per-room) | Content snapshot and a shuffled deck per room | Accepted as design | 2026-11-27 |
| [D-018](#d-018--room-lifecycle-expiry-timers-host-failover-presence) | Room lifecycle: expiry, timers, host failover, presence | Accepted as design | 2026-11-27 |
| [D-019](#d-019--room-code-format-and-join-links) | Room code format and join links | Accepted as design | 2026-11-27 |
| [D-020](#d-020--repo-docs-are-the-source-of-truth-claude-docs-are-read-only-mirrors) | Repo docs are the source of truth; Claude Docs are read-only mirrors | Accepted | 2026-11-27 |
| [D-021](#d-021--the-game-engine-is-pure-and-portable) | The game engine is pure and portable | Accepted as design | 2026-11-27 |
| [D-022](#d-022--server-authoritative-clients-no-optimistic-game-state) | Server-authoritative clients; no optimistic game state | Accepted as design | 2026-11-27 |
| [D-023](#d-023--payload-on-postgres-after-the-move-uuid-ids-migrations-in-the-build) | Payload on Postgres after the move: uuid IDs, migrations in the build | Accepted as design | 2026-11-27 |
| [D-024](#d-024--content-leaves-figma-through-seed-files-in-the-repo-export-first) | Content leaves Figma through seed files in the repo; export first | Accepted as design | 2026-11-27 |
| [D-025](#d-025--abuse-controls-token-first-rate-limits-botid-csp) | Abuse controls: token-first rate limits, BotID, CSP | Accepted as design | 2026-11-27 |
| [D-026](#d-026--monitoring-and-backups) | Monitoring and backups | Accepted as design | 2026-11-27 |
| [D-027](#d-027--mobile-release-pipeline-github-actions--fastlane-no-ionic-appflow) | Mobile release pipeline: GitHub Actions + fastlane, no Ionic Appflow | Proposed | 2026-11-27 |
| [D-028](#d-028--store-developer-accounts-individual-or-organization) | Store developer accounts: individual or organization | Proposed | 2026-11-27 |
| [D-029](#d-029--one-production-domain-for-web-api-app-links-and-email) | One production domain for web, API, app links and email | Proposed | 2026-11-27 |
| [D-030](#d-030--real-routes-full-screen-layout-tailwind-tokens-pwa-first) | Real routes, full-screen layout, Tailwind tokens, PWA first | Accepted as design | 2026-11-27 |
| [D-031](#d-031--engine-action-rules-table-fail-closed) | Engine action rules table, fail closed | Proposed | 2026-11-27 |
| [D-032](#d-032--seat-tokens-256-bit-bearer-header-stored-hashed) | Seat tokens: 256-bit, bearer header, stored hashed | Proposed | 2026-11-27 |
| [D-033](#d-033--room-api-errors-retries-and-versions) | Room API errors, retries and versions | Proposed | 2026-11-27 |
| [D-034](#d-034--room-expiry-from-the-last-real-action) | Room expiry from the last real action | Proposed | 2026-11-27 |
| [D-035](#d-035--shuffled-content-deck-stored-with-the-room) | Shuffled content deck stored with the room | Proposed | 2026-11-27 |
| [D-036](#d-036--one-strike-threshold-limit-in-code-15) | One strike-threshold limit in code (1–5) | Proposed | 2026-11-27 |
| [D-051](#d-051--end-to-end-test-and-room-sync-details-beyond-the-plan) | End-to-end test and room sync: details beyond the plan | Proposed | 2026-12-05 |
| [G-001](#g-001--core-loop-strike-safe-forfeit-next-round) | Core loop: strike, safe forfeit, next round | Accepted — current behaviour | 2026-11-27 |
| [G-002](#g-002--elimination-and-victory-last-player-standing) | Elimination and victory: last player standing | Accepted — current behaviour | 2026-11-27 |
| [G-003](#g-003--strike-threshold-limits) | Strike threshold limits | Proposed — needs decision | 2026-11-27 |
| [G-004](#g-004--pass--play-rules) | Pass & Play rules | Accepted — current behaviour | 2026-11-27 |
| [G-005](#g-005--who-gets-the-strike-in-each-linked-mode) | Who gets the strike in each linked mode | Accepted — current behaviour | 2026-11-27 |
| [G-006](#g-006--scoring-values-per-mode) | Scoring values per mode | Accepted — current behaviour | 2026-11-27 |
| [G-007](#g-007--jury-consensus-modes-and-required-votes) | Jury consensus modes and required votes | Accepted — current behaviour | 2026-11-27 |
| [G-008](#g-008--hivemind-answer-matching) | Hivemind answer matching | Accepted — current behaviour | 2026-11-27 |
| [G-009](#g-009--bomb-link-fuse-and-cap-calls) | Bomb Link fuse and cap calls | Accepted — current behaviour | 2026-11-27 |
| [G-010](#g-010--phase-timers) | Phase timers | Accepted — current behaviour | 2026-11-27 |
| [G-011](#g-011--room-codes) | Room codes | Accepted — current behaviour | 2026-11-27 |
| [G-012](#g-012--joining-a-room-2-to-10-devices-nicknames) | Joining a room: 2 to 10 devices, nicknames | Accepted — current behaviour | 2026-11-27 |
| [G-013](#g-013--host-failover-timing) | Host failover timing | Accepted — current behaviour | 2026-11-27 |
| [G-014](#g-014--safe-play-policy) | Safe-play policy | Accepted — current behaviour | 2026-11-27 |
| [G-015](#g-015--profanity-filter) | Profanity filter | Accepted — current behaviour | 2026-11-27 |
| [G-016](#g-016--word-chain-is-honour-based-no-dictionary-check) | Word Chain is honour-based; no dictionary check | Proposed — needs decision | 2026-11-27 |
| [G-017](#g-017--stem-density-at-least-30-common-words) | Stem density: at least 30 common words | Accepted — current behaviour | 2026-11-27 |
| [G-018](#g-018--bots-demo-or-launch-feature) | Bots: demo or launch feature | Proposed — needs decision | 2026-11-27 |
| [G-019](#g-019--content-tone-west-african--nigerian-party-humour) | Content tone: West African / Nigerian party humour | Accepted — current behaviour | 2026-11-27 |
| [G-020](#g-020--audience-and-age-rating) | Audience and age rating | Proposed — needs decision | 2026-11-27 |
| [G-021](#g-021--host-failover-20-s-without-a-heartbeat) | Host failover: 20 s without a heartbeat | Proposed | 2026-11-27 |
| [G-022](#g-022--play-rules-tightened-in-phase-1) | Play rules tightened in phase 1 | Proposed | 2026-11-27 |

---

# Engineering, platform and process (D)

## D-001 — Repo in git, LF line endings, executable Figma scripts

- **Status:** Accepted
- **Date:** 2026-11-26
- **Decided by:** agent recommendation, accepted by the user (phase 0)
- **Context:** The project came out of Figma Make with no version control. The `.figma/make/*` lifecycle scripts run on Linux and break with CRLF line endings.
- **Decision:** The project lives in git. `.gitattributes` forces LF everywhere (`* text=auto eol=lf`) and keeps the Git LFS rules for binaries. The `.figma/make/*` scripts are marked executable in git.
- **Consequences:** Windows editors must not convert files to CRLF. New binary types go through LFS. Never drop the executable bit on `.figma/make/*` (AGENTS.md says they must stay executable).
- **Revisit when:** The `.figma` scripts are deleted after the hosting move (D-007).
- **Links:** `.gitattributes`, `.figma/make/`, [AGENT_RULES.md](AGENT_RULES.md)

## D-002 — Commit identity, private remote, push credentials

- **Status:** Accepted
- **Date:** 2026-11-27
- **Decided by:** user
- **Context:** The machine's global git email is a work address and must not appear in this project. The repo will hold seed files with secret game answers (D-024).
- **Decision:**
  - Commits are authored as `anesumupesa@gmail.com` through the repo-local git config. Never use the machine's global git email.
  - Remote `origin` is `github.com/Mupesa/Olodo`. It was made private on 2026-11-27 and must stay private.
  - Pushing uses a repo-local git credential helper that takes the `Mupesa` account's token from `gh`. The machine's active gh account (`anesumupesa-beep`) has no access to the repo.
  - Push only when the user asks, every time.
- **Consequences:** Check `git config user.email` (repo-local) before committing. Never write a token into the repo, docs or logs. Making the repo public would expose secret answers (needs the user's OK, and the seeds must leave first).
- **Revisit when:** The repo moves to a GitHub organization, or the seed files stop holding secrets.
- **Amended by:** D-044 (remote, visibility and push account). The commit email is unchanged.
- **Links:** [ACCOUNTS.md](ACCOUNTS.md) (GitHub accounts), [AGENT_RULES.md](AGENT_RULES.md) sections 9 and 10

## D-003 — Toolchain pinned: Node 24.22.3, pnpm 10.34.3

- **Status:** Accepted
- **Date:** 2026-11-26
- **Decided by:** template default, confirmed by agent recommendation
- **Context:** Figma Make pins its toolchain in `.mise.toml`. This machine's global Node is 22.
- **Decision:** Node 24.22.3 and pnpm 10.34.3, pinned in `.mise.toml` and in `.github/workflows/ci.yml`. Local commands run through Volta so they use the pinned versions.
- **Consequences:** Change a version in both files at once. Do not run project commands with the global Node 22.
- **Revisit when:** Node 24 leaves LTS, or the hosting move changes the runtime.
- **Links:** `.mise.toml`, `.github/workflows/ci.yml`, `package.json` (`engines`)

## D-004 — Type errors fail the build; CI runs typecheck and tests

- **Status:** Accepted
- **Date:** 2026-11-27
- **Decided by:** agent recommendation, accepted by the user
- **Context:** The exported template ignored type errors at build time. CI cannot run `pnpm build` because Payload needs Figma's platform env vars.
- **Decision:** `ignoreBuildErrors` is removed. CI runs `pnpm install --frozen-lockfile`, `pnpm typecheck` and `pnpm test` (Vitest) on every push and pull request. No build in CI until the hosting move.
- **Consequences:** A type error blocks the Figma Make deploy. The lockfile must be committed and current. A green CI does not prove the app builds.
- **Revisit when:** The hosting move (D-007) lands; then CI adds migrations and a full build (ARCHITECTURE "CI/CD after the move").
- **Links:** `.github/workflows/ci.yml`, `next.config.ts`, [PLAN.md](PLAN.md) phase 0

## D-005 — Known bugs are kept as `it.fails` tests

> **Update 2026-11-27:** phase 1 fixed all 7 known bugs; the `it.fails` block in `src/lib/roomEngine.test.ts` is empty. Keep the convention for future bugs.

- **Status:** Accepted
- **Date:** 2026-11-26
- **Decided by:** agent recommendation
- **Context:** The code review found launch-blocking engine bugs that are not fixed yet.
- **Decision:** Each known bug has an `it.fails(...)` test that passes while the bug exists. When a fix lands, the test starts failing; switch it to `it(...)` in the same change.
- **Consequences:** A failing `it.fails` test means a bug was fixed (or the test broke), not a regression. Never delete these tests to make CI green.
- **Revisit when:** The known-bugs block in the test file is empty.
- **Links:** `src/lib/roomEngine.test.ts:345` ("known bugs (fix in phase 1)")

## D-006 — Web first, then Android and iOS from the same codebase

- **Status:** Accepted
- **Date:** 2026-11-26
- **Decided by:** user
- **Context:** The user wants a production web game first and store apps later, without a second codebase.
- **Decision:** Ship the web app first (phases 0–3), then Android and iOS (phase 4) from the same repo and the same player screens.
- **Consequences:** Player screens must not depend on Next.js-only APIs (D-013, D-015). The API must serve native clients (D-012).
- **Revisit when:** The user changes the platform order.
- **Links:** [ARCHITECTURE.md](ARCHITECTURE.md) "How it gets built", [PLAN.md](PLAN.md)

## D-007 — Leave Figma Make for Vercel + Neon + Vercel Blob at the start of phase 2

- **Status:** Accepted
- **Date:** 2026-11-27 (proposed); accepted 2026-12-05
- **Decided by:** agent recommendation (architecture review); accepted by the user in chat on 2026-12-05 ("Accept D-007 and start P2.02")
- **Amended by:** D-039. Neon is a direct account in `aws-us-east-1`, not through the Vercel Marketplace.
- **Context:** Today nobody can run the app outside Figma Make, CI cannot build, and Figma's beta database holds the only copy of the content with no backups. Roles and login built on Figma's sign-in would have to be rebuilt.
- **Decision:** At the start of phase 2 (not phase 3), move hosting to Vercel on the **Pro** plan, Postgres to Neon (through the Vercel Marketplace), and media to Vercel Blob. Phase 1 fixes ship on Figma first. Content edits freeze in Figma during the cut-over (an estimated 3–5 developer-days).
- **Consequences:** Hobby is not suitable for a public launch: Vercel's terms allow Hobby only for personal or non-commercial use (see [ACCOUNTS.md](ACCOUNTS.md)). Rough running cost at launch is $40–120 a month before polling traffic. Unlocks local development, CI builds, backups, D-009, D-014, D-023 and D-026. Until approved, follow the Figma rules in AGENTS.md (no `db`, `secret` or storage plugin changes).
- **Revisit when:** The user picks another host (Cloudflare is the named alternative) or other timing.
- **Links:** [ARCHITECTURE.md](ARCHITECTURE.md) "Hosting, environments and operations", [ACCOUNTS.md](ACCOUNTS.md), [PLAN.md](PLAN.md) phase 2

## D-008 — Stay on Payload 4.0.0-beta.11, all `@payloadcms/*` packages pinned together

- **Status:** Proposed
- **Date:** 2026-11-27
- **Decided by:** agent recommendation
- **Context:** The content model is built on Payload 4.0.0-beta.11. The stable line is 3.94 (a downgrade); the newest beta was beta.12 on 2026-11-27. The adapters needed after the move exist at beta.11.
- **Decision:** Stay on 4.0.0-beta.11. Pin `payload` and every `@payloadcms/*` package to the same exact version (no `^`), and upgrade them together in one change.
- **Consequences:** No mixing beta versions. `@payloadcms/figma` keeps its own version until it is removed after the move.
- **Revisit when:** Payload 4.0 ships stable, or a beta fixes a bug we hit.
- **Links:** `package.json`, [ARCHITECTURE.md](ARCHITECTURE.md) "Payload configuration after the move"

## D-009 — Live rooms move to a `live_rooms` Postgres table; compare-and-set writes now

- **Status:** Accepted as design
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (architecture review)
- **Context:** Rooms are short-lived, write-heavy and hold player secrets, which suits neither CMS hooks nor the admin UI. Today's writes overwrite each other (no version check). Figma's adapter has no real transactions.
- **Decision:** Now (on Figma): every room write is a compare-and-set on `version`; on conflict re-read, re-apply, retry up to 3 times, then return 503. After the move: rooms leave Payload for a plain `live_rooms` table (code, version, status, state as JSONB, expiry), written with `UPDATE … WHERE code = $1 AND version = $2`. Payload keeps only `match-summaries` for stats.
- **Consequences:** Prove Figma's conditional update is atomic (20 parallel writes, exactly one wins) before relying on it. Do not depend on the undocumented `updateOne({ options: { atomic: true } })`. The `party-rooms` collection is temporary.
- **Revisit when:** The atomicity test fails, or room traffic needs a store other than Postgres.
- **Links:** `src/collections/PartyRooms.ts`, `src/app/api/rooms/`, [ARCHITECTURE.md](ARCHITECTURE.md) "Where rooms live"

## D-010 — Polling with 304 at launch; WebSockets at the scale step

- **Status:** Accepted as design
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (architecture review)
- **Context:** Phones poll every 1.1s today (`src/components/PlayerDeviceFrame.tsx:252`), which is the biggest running cost.
- **Decision:** Launch with polling that gets a 304 "unchanged" reply (1s in timed phases, 2–3s otherwise). Switch to WebSockets on Vercel with Upstash Redis pub/sub when any of these holds: sustained peaks above about 300 concurrent rooms, a polling bill above $300 a month, or p95 above 1.5s from a tap to the other phones updating.
- **Consequences:** Every visible change must bump `version`; the bomb's urgency is computed from the clock today and must become timed state first. Actions stay HTTP POSTs even with WebSockets. The transport stays hidden behind `useRoom` (D-022).
- **Revisit when:** Any trigger above is hit, or the host changes.
- **Links:** `src/lib/roomEngine.ts:1532` (urgency from the clock), [ARCHITECTURE.md](ARCHITECTURE.md) "Transport"

## D-011 — Player and TV tokens; no public room list

- **Status:** Accepted as design
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (architecture review)
- **Context:** Seat secrets are 96 bits, stored in plain text and sent in the URL query string (`src/lib/roomEngine.ts:49`, `src/app/api/rooms/[code]/route.ts:18`). `GET /api/rooms` lists active rooms to anyone.
- **Decision:** Players get a 256-bit random token sent as `Authorization: Bearer`, stored only as a SHA-256 hash and compared in constant time. The TV gets a viewer token for one room (at most 2 per room, removable by the host). The public room list is deleted. Tokens live in `localStorage` on the web and Capacitor Preferences in the apps; secure storage waits until there are user accounts.
- **Consequences:** No secrets in URLs or logs. The TV view opens by code plus viewer token only.
- **Revisit when:** User accounts are added.
- **Links:** `src/app/api/rooms/route.ts` (`GET`), [ARCHITECTURE.md](ARCHITECTURE.md) "Identity and abuse"

## D-012 — `/api/v1` is the single, backward-compatible contract

- **Status:** Accepted as design
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (architecture review)
- **Context:** Store builds freeze their code, so an app version in someone's pocket keeps calling the API it shipped with.
- **Decision:** Web and native clients use only `/api/v1`. Errors are `{error: {code, message, retryable}}` with stable codes. Every action carries a `clientActionId` (the server replays the stored result for duplicates). Clients send `X-Olodo-Client`; the server returns 426 below a `minClientVersion` kept in the `GameMechanics` global. Schemas are zod 4 in `src/shared/contract/` with a generated OpenAPI file.
- **Consequences:** Never remove or rename a field or error code in v1; add new ones. Breaking changes need `/api/v2` running beside v1. Every action declares who may send it and in which phase (ARCHITECTURE action table).
- **Revisit when:** A breaking change is unavoidable.
- **Links:** [ARCHITECTURE.md](ARCHITECTURE.md) "API v1"

## D-013 — One package with folder boundaries; no pnpm workspace yet

- **Status:** Proposed
- **Date:** 2026-11-27
- **Decided by:** agent recommendation
- **Context:** The mobile build must reuse the player screens without pulling in Next.js or server code. Figma Make expects the app at the repo root.
- **Decision:** Keep one package. Draw boundaries with folders: `src/shared/` (contract and Pass & Play rules), `src/server/` (engine), `src/client/` (screens, no `next/*` imports), `mobile/` (Vite + Capacitor, own tsconfig that sees only `shared` and `client`).
- **Consequences:** Lint rules enforce the import boundaries. Each folder can become a package later.
- **Revisit when:** A second server or app needs the engine, or the folder rules keep breaking.
- **Links:** [ARCHITECTURE.md](ARCHITECTURE.md) "Code layout"

## D-014 — Content editing moves to the Payload admin; `/studio` keeps live ops; roles

- **Status:** Proposed
- **Date:** 2026-11-27
- **Decided by:** agent recommendation
- **Context:** The Ops Studio's server actions disagree with the schema's limits and fake success for anonymous calls (`src/app/(frontend)/actions.ts:363`). The Payload admin already enforces the schema.
- **Decision:** Create, edit and delete content in `/admin` with drafts and versions (25 per document). `/studio` keeps live rooms, KPIs, the stem lab and the simulator, behind a server-side login and role check. Roles: **admin** (users, deletes, everything), **editor** (content and media, can publish), **operator** (game settings, rooms, read the audit log). Payload's own email-and-password login with lockout after 5 attempts and password resets by email (Resend). Phase 1 stopgap: today's studio goes behind a server-side login at `/studio`.
- **Consequences:** Password-reset email needs a verified sending domain (D-029, [ACCOUNTS.md](ACCOUNTS.md) Resend). One `hasRole()` helper replaces the eight copies of `isPayloadAdmin`.
- **Revisit when:** More than a handful of editors, or Google/GitHub sign-in is wanted.
- **Links:** `src/components/OpsStudio.tsx`, `src/collections/Admins.ts`, [ARCHITECTURE.md](ARCHITECTURE.md) "Admin and the Ops Studio"

## D-015 — Mobile apps: Capacitor 8 with a bundled Vite build; never `server.url`

- **Status:** Proposed
- **Date:** 2026-11-27
- **Decided by:** agent recommendation
- **Context:** Next.js static export cannot build this app. Loading the hosted site in a shell is not meant for production per Capacitor's docs, gives no offline play, and risks Apple guideline 4.2 ("website wrapper").
- **Decision:** Android and iOS apps are Capacitor 8 shells around a Vite build in `mobile/` that bundles the player screens from `src/client/`. Never use Capacitor's `server.url` in a release build. Native plugins: haptics, keep-awake, barcode scanner, preferences, app, status bar, splash, share, network.
- **Consequences:** Links and API calls come from configured values (`PUBLIC_WEB_ORIGIN`, `API_BASE`), not the page origin; CORS allows `capacitor://localhost` and `https://localhost`. Needs Xcode 26+, iOS 15+, Android minSdk 24 / targetSdk 36.
- **Revisit when:** Store review rejects the app, or a UI rewrite (React Native) becomes worth it.
- **Links:** [ARCHITECTURE.md](ARCHITECTURE.md) "Mobile apps", D-027, D-028

## D-016 — Secret answers never reach a client before reveal

- **Status:** Accepted (launch blocker today)
- **Date:** 2026-11-27
- **Decided by:** user and agent recommendation
- **Context:** The home page sends the whole catalog to the browser (`src/app/(frontend)/page.tsx:5`), including every party pack's `secretWord` and `truthAnswer` (`src/lib/catalog.ts:134`). `party-packs` is publicly readable (`src/collections/PartyPacks.ts:11`).
- **Decision:** `secretWord` and `truthAnswer` exist only on the server until the reveal phase, and then only inside that room's projected state. The public catalog (`getPublicCatalog()`) carries prompts, stems and game settings only. Party packs and audit logs load in a `server-only` module. Bots get no secrets.
- **Consequences:** No pack secrets in page props, the Pass & Play bundle, the offline mobile catalog, API responses before reveal, or logs. A test must prove a fresh public page holds no secret answer.
- **Revisit when:** Never relaxed; only tightened.
- **Links:** `src/lib/catalog.ts`, `src/lib/roomEngine.ts:1496` (`projectRoomForPlayer`), [ARCHITECTURE.md](ARCHITECTURE.md) "Reads: public vs server-only", [PLAN.md](PLAN.md) phase 1

## D-017 — Content snapshot and a shuffled deck per room

- **Status:** Accepted as design
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (architecture review)
- **Context:** Each round picks content by `packs[(round - 1) % packs.length]` (`src/lib/roomEngine.ts:224`, and the same pattern for every mode), so every room gets the same first secret word. Catalog edits mid-match change a running game.
- **Decision:** At match start, copy the content the match needs (including secrets, server-side only) into the room, with a shuffled order from the injected random source (D-021). Rounds draw from this deck without repeats until it runs out. Fib & Flame options get random IDs.
- **Consequences:** Content edits affect only new matches. Room state grows. Tests can seed the shuffle.
- **Revisit when:** Decks grow large enough that the snapshot slows room writes.
- **Links:** `src/lib/roomEngine.ts:212` (`dealModeRound`), G-005, G-006

## D-018 — Room lifecycle: expiry, timers, host failover, presence

- **Status:** Accepted as design
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (architecture review)
- **Context:** Rooms never expire today. `evaluateRoomTimeouts` advances at most one phase per request. Heartbeats would collide with game actions under compare-and-set.
- **Decision:**
  - Timers stay lazy (state advances when a request arrives), but evaluation loops until nothing changes, with a cap.
  - Rooms expire 30 min idle in the lobby, 20 min idle in a game, 15 min after the match ends. Reads after expiry return 410 `ROOM_EXPIRED`. An hourly Vercel Schedule deletes rooms expired for over a day (on Figma, room creation sweeps a few instead).
  - Host failover after 20s without a heartbeat, promoting the most recently seen human (seen within 10s), as a compare-and-set write. Today's values differ (G-013).
  - Presence is stored per seat, written at most every 5s, and never bumps the room version.
- **Consequences:** Clients must handle 410 with a "room gone" screen. Changing these numbers is a game-feel change: record it here.
- **Revisit when:** Failover misfires on Nigerian mobile networks (a listed "prove before relying" item).
- **Links:** `src/lib/roomEngine.ts:883`, [ARCHITECTURE.md](ARCHITECTURE.md) "Timers and lifecycle"

## D-019 — Room code format and join links

- **Status:** Accepted as design
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (architecture review)
- **Context:** Codes are 4 characters from a 32-symbol alphabet (G-011), about 1 million codes. QR codes today encode `?room=` on the page origin.
- **Decision:** Keep 4-character codes. Joining is allowed only in the lobby; hosts can lock and kick; joins are rate-limited. Move to 5 characters above about 5,000 live rooms. QR codes and shared links encode `https://<production domain>/join/ABCD`, which opens the app through universal links / app links when installed and the website otherwise.
- **Consequences:** The join route must accept both 4 and 5 characters before the switch. QR codes depend on the production domain (D-029).
- **Revisit when:** Live rooms approach 5,000, or code guessing shows up in logs.
- **Links:** `src/lib/roomEngine.ts:16`, `src/lib/qrEncoder.ts`, [ARCHITECTURE.md](ARCHITECTURE.md) "Links and QR codes"

## D-020 — Repo docs are the source of truth; Claude Docs are read-only mirrors

- **Status:** Accepted
- **Date:** 2026-11-27
- **Decided by:** user
- **Context:** The roadmap and architecture were first written as Claude Docs. Several agents (Claude Code, Google Antigravity) work from the repo and cannot all read those docs.
- **Decision:** Files in `docs/` and the root `README.md` are the source of truth. Claude Docs copies (for example the architecture mirror linked at the top of ARCHITECTURE.md) are read-only mirrors. Edit the repo file; a mirror is refreshed from it, never the other way round.
- **Consequences:** If a mirror and the repo disagree, the repo wins. Do not record decisions only in chat or in a mirror.
- **Revisit when:** The team adopts another shared docs tool.
- **Links:** [ARCHITECTURE.md](ARCHITECTURE.md) line 4, [AGENT_RULES.md](AGENT_RULES.md), [README](../README.md)

## D-021 — The game engine is pure and portable

- **Status:** Accepted as design
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (architecture review)
- **Context:** `roomEngine.ts` imports `node:crypto` and reads `Date.now()` directly, so it cannot run in a browser or app, and tests are not repeatable.
- **Decision:** Randomness (Web Crypto by default, seeded in tests) and the clock are injected. ID and secret minting move out of the engine. Target shape: `reduce(state, seat, action, ctx) → {state, events, rejection}`, plus `tick`, `nextDeadline` and `project(viewer)`. Stored state carries `engineVersion` and `schemaVersion`. A lint rule bans `next`, `payload` and `node:*` imports in the engine folder.
- **Consequences:** Pass & Play rules become a pure reducer in `src/shared/game/` with the same approach. Old WebSocket connections and stored rooms can be matched to their engine version.
- **Revisit when:** Never loosened without a new entry.
- **Links:** `src/lib/roomEngine.ts:1`, [ARCHITECTURE.md](ARCHITECTURE.md) "Engine changes"

## D-022 — Server-authoritative clients; no optimistic game state

- **Status:** Accepted as design
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (architecture review)
- **Context:** Rooms hold secret roles, and every action already returns the new room.
- **Decision:** The server is the only source of truth. Clients never predict game state; buttons show their own pending state. One `useRoom(code)` hook hides the transport and returns the room, a connection status and `send(action)`. Polling never overlaps, pauses while hidden, backs off on errors and ignores replies older than the version it holds. No state library.
- **Consequences:** Latency shows as pending buttons, not wrong screens. Switching to WebSockets (D-010) changes nothing above the hook.
- **Revisit when:** Measured tap-to-update latency makes the game feel broken.
- **Links:** [ARCHITECTURE.md](ARCHITECTURE.md) "Client architecture"

## D-023 — Payload on Postgres after the move: uuid IDs, migrations in the build

- **Status:** Accepted as design (applies only once D-007 is approved)
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (architecture review)
- **Context:** The move replaces `buildFigmaConfig()` with Payload's own `buildConfig`. Generated types and stored IDs are strings today.
- **Decision:** Use `@payloadcms/db-postgres` (not `db-vercel-postgres`, which depends on the retired `@vercel/postgres`), the Lexical editor and `@payloadcms/storage-vercel-blob`. `idType: 'uuid'` keeps IDs as strings. `push: false` everywhere; the build runs `payload migrate` before `pnpm build`, so a failed migration stops the deploy. Schema changes are additive first and removals later. Remove what only existed for Figma (MCP plugin and its OAuth route, GraphQL, the Figma image loader, `.figma` scripts, `make-custom-code.tsx`, `FIGMA_*` variables).
- **Consequences:** An instant rollback does not roll back the schema. CI checks that no schema change lacks a migration.
- **Revisit when:** Payload changes its migration model in a 4.x release.
- **Links:** `src/payload.config.ts`, [ARCHITECTURE.md](ARCHITECTURE.md) "Payload configuration after the move", "Environments"

## D-024 — Content leaves Figma through seed files in the repo; export first

- **Status:** Accepted as design
- **Date:** 2026-11-27
- **Decided by:** agent recommendation, accepted by the user (repo made private for it, D-002)
- **Context:** Figma's database holds the only copy of the prompts, stems, packs and game settings, with no backup.
- **Decision:** A read-only export script writes `seed/*.json` for prompts, stems, party packs and game settings (skips rooms and admins; archives audit logs separately). An idempotent seed script upserts by `code` / `letters` with `context: { disableRevalidate: true, skipAudit: true }`. The export runs early in phase 1, before other risky work.
- **Consequences:** Seed files hold secret answers, so the repo stays private (D-002). The seed files become the content backup until Neon backups exist.
- **Revisit when:** Content moves fully into the new database and backups (D-026) are proven.
- **Amended by:** D-044. The repo is public, so seed files with secret answers are not committed; P0.09 decides where they live.
- **Links:** [ARCHITECTURE.md](ARCHITECTURE.md) "Moving the content out of Figma", [PLAN.md](PLAN.md) phase 1

## D-025 — Abuse controls: token-first rate limits, BotID, CSP

- **Status:** Accepted as design
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (architecture review)
- **Context:** Nigerian carriers put many users behind one IP (CGNAT), so strict IP limits would block real parties.
- **Decision:** Rate limits key on the seat token where possible; IP limits stay generous (Vercel Firewall: create and join 20/min per IP, actions 240/min per IP, admin login 5/min per IP; in code: create 5/min, join 20/min with 10 failed codes per 10 min, actions 3/s per seat with burst 8). BotID basic checks on room create and join. A static Content Security Policy, shipped report-only first; the admin gets its own policy. App Attest and Play Integrity replace BotID inside the apps if BotID does not work there.
- **Consequences:** The Figma custom-HTML injector goes (it defeats a CSP). Nonces are avoided so the landing page stays static.
- **Revisit when:** Abuse shows up, or the CSP report shows breakage.
- **Links:** [ARCHITECTURE.md](ARCHITECTURE.md) "Security", "Identity and abuse"

## D-026 — Monitoring and backups

- **Status:** Accepted as design
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (architecture review)
- **Context:** There is no monitoring and no backup today.
- **Decision:** Sentry (`@sentry/nextjs`, `@payloadcms/plugin-sentry`, later the apps) with personal data off. Vercel Observability for room counts and latency. A `/api/health` route that checks the database, pinged by a free uptime monitor. Alerts on the Sentry error rate and Vercel spend. Neon point-in-time restore with the history window raised to the plan maximum (Neon's default on paid plans is only 1 day), a nightly `pg_dump` stored outside Neon, a branch snapshot before each production migration, and one restore drill before launch.
- **Consequences:** Needs the Sentry and uptime accounts ([ACCOUNTS.md](ACCOUNTS.md)). Restore storage is billed per GB-month.
- **Revisit when:** The launch load test or the first incident shows a gap.
- **Links:** [ARCHITECTURE.md](ARCHITECTURE.md) "Monitoring and backups", [PLAN.md](PLAN.md) phase 3

## D-027 — Mobile release pipeline: GitHub Actions + fastlane, no Ionic Appflow

- **Status:** Proposed
- **Date:** 2026-11-27
- **Decided by:** agent recommendation
- **Context:** Store builds need signing, upload and build numbers. Ionic Appflow is the paid hosted alternative; Ionic has stopped selling new subscriptions and plans to retire it (see [ACCOUNTS.md](ACCOUNTS.md)).
- **Decision:** GitHub Actions builds the apps: a macOS runner builds iOS and uploads to TestFlight with fastlane (App Store Connect API key); an Ubuntu runner builds Android and uploads to Play internal testing (Google Play service account). Version numbers follow `package.json`; build numbers are the CI run number. No Appflow.
- **Consequences:** Signing material and API keys live in GitHub Actions secrets ([ACCOUNTS.md](ACCOUNTS.md)). macOS runner minutes cost about 10 times Linux minutes on a private repo. How iOS certificates are managed (fastlane match or manual) is still open.
- **Revisit when:** CI minutes cost more than a hosted service, or a store change breaks fastlane.
- **Links:** [ARCHITECTURE.md](ARCHITECTURE.md) "Release pipeline", [PLAN.md](PLAN.md) phase 4

## D-028 — Store developer accounts: individual or organization

- **Status:** Proposed — needs the user's decision
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (options only)
- **Context:** The account type decides the publisher name shown in both stores, whether a D-U-N-S number and a legal entity are needed, and whether Google Play's 12-tester rule applies. Organization setup has the longest lead time of any account.
- **Decision (options):**
  - **A. Individual on both stores.** Fastest and cheapest. The App Store shows the user's legal name as seller. A new personal Play account must run a closed test with at least 12 testers opted in for 14 days in a row before it can apply for production. Play personal accounts can convert to organization later (one-way).
  - **B. Organization on both stores.** Needs a registered legal entity (no trade names), a free D-U-N-S number (Google says up to 30 days), a working public website and an email on the organization's domain. The stores show the company name. Play's 12-tester rule is stated for personal accounts only.
  - **Recommendation:** B if a company exists or will be registered before phase 4; start the D-U-N-S request as soon as the company exists. Otherwise A, and recruit the 12 Play testers early.
- **Consequences:** Blocks phase 4 store setup. B also depends on the domain (D-029).
- **Revisit when:** A company is registered, or the store rules change.
- **Links:** [ACCOUNTS.md](ACCOUNTS.md) "Individual or organization developer accounts"

## D-029 — One production domain for web, API, app links and email

- **Status:** Proposed — needs the user's decision (no domain chosen yet)
- **Date:** 2026-11-27
- **Decided by:** agent recommendation
- **Context:** QR codes, universal links / app links, admin password-reset email, store listings and organization enrollment all need a domain we own.
- **Decision:** Buy one domain. The website and `/api/v1` live on it; QR codes encode `https://<domain>/join/ABCD`; it serves `/.well-known/apple-app-site-association` and `/.well-known/assetlinks.json`; transactional email sends from a subdomain (for example `notifications.<domain>`); support and privacy contact addresses live on it.
- **Consequences:** Choose it before phase 2's Resend setup and before any QR code is printed or shared publicly. Changing it later breaks printed QR codes and installed apps' links.
- **Revisit when:** A brand rename.
- **Links:** D-014, D-019, D-028, [ACCOUNTS.md](ACCOUNTS.md) "Domain registrar and DNS"

## D-030 — Real routes, full-screen layout, Tailwind tokens, PWA first

- **Status:** Accepted as design
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (architecture review)
- **Context:** Today everything is one page with tabs inside a fake phone bezel, styled by about 4,350 lines of hand-written CSS.
- **Decision:** Routes: `/` (static landing, no catalog), `/play` (Pass & Play), `/join/[code]`, `/room/[code]`, `/tv/[code]`, `/studio` (login required; simulator at `/studio/lab`). No bezel in production: full-screen with `dvh` and safe-area insets. Colour, type, spacing and radius tokens in Tailwind v4 `@theme`; rewrite a screen in Tailwind utilities when it is next touched and delete old CSS once unused. Accessibility: 12px minimum text, visible focus, reduced motion, real `<dialog>`, zoom allowed. A web app manifest in phase 2 before native work.
- **Consequences:** Fixed pages stay static (AGENTS.md). Studio CSS loads only on `/studio`.
- **Revisit when:** A design system package is adopted.
- **Links:** [ARCHITECTURE.md](ARCHITECTURE.md) "Web frontend", `src/app/(frontend)/styles.css`

## D-031 — Engine action rules table, fail closed

- **Status:** Proposed
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (phase 1 implementation); awaiting user acceptance
- **Context:** Phase 1 (P1.09, P1.10) moved "who may act, and when" out of scattered `if` checks into one table in `src/lib/roomEngine.ts` (`ACTION_RULES`, `checkActionAllowed`).
- **Decision:** Every action type has a row: who may send it, which room statuses allow it, and whether the sender must be alive. An action with no row is rejected (`INVALID_REQUEST`). Check order: `ELIMINATED` (only while playing or forfeit), then `NOT_ALLOWED` (role), then `PHASE_MISMATCH` (status), then per-mode checks inside each case (phase, current speaker, bomb holder, hot seat, own-console tile). All gameplay actions need status `playing`: nothing during a forfeit. Engine errors return `{ error, code }`.
- **Refines ARCHITECTURE.md:** eliminated seats may still run the room as host and resolve forfeits (CONFIRM, SKIP_AFK, RETURN_TO_LOBBY, REMOVE_PLAYER, OPEN_VOTING, REROLL/RESOLVE_FORFEIT) and heckle, so a room whose host is out never gets stuck. `START_MATCH` is allowed in lobby or victory; `RETURN_TO_LOBBY` in playing, forfeit or victory.
- **Consequences:** New actions must add a table row and a rejection test. Silent `return {}` no-ops are gone.
- **Revisit when:** The `/api/v1` contract is written (P2.14); the table is its source.
- **Links:** P1.09, P1.10, merge `663a03e`

## D-032 — Seat tokens: 256-bit, bearer header, stored hashed

- **Status:** Proposed
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (phase 1 implementation); awaiting user acceptance
- **Context:** P1.12. The old 96-bit secret was stored in plain text and sent in the URL query string.
- **Decision:** Seat tokens are 32 random bytes (base64url, 43 characters), sent only as `Authorization: Bearer`, stored as SHA-256 hashes and compared with `timingSafeEqual`. The stored field keeps its name `playerSecrets` (now holding hashes) to avoid touching engine code. Bots get no token. A join that carries a valid token gets its seat back with the same token.
- **Consequences:** Seats in rooms live at deploy time stop working (their plaintext secrets never match a hash): deploy between games. Tokens never appear in URLs or logs.
- **Revisit when:** App accounts exist (phase 4+), or WebSocket tickets arrive (S.02).
- **Links:** D-011, P1.12, `src/lib/roomService.ts`

## D-033 — Room API errors, retries and versions

- **Status:** Proposed
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (phase 1 implementation); awaiting user acceptance
- **Context:** P1.07, P1.14. Phones on flaky networks retry; concurrent writes used to be lost.
- **Decision:** Room writes are compare-and-set on `version` with up to 3 retries, then 503 `BUSY` (retryable). Errors are `{ error: { code, message, retryable }, room? }`. `clientActionId` is required on every action; each seat's last 32 accepted ids are kept and a duplicate returns the current room without re-applying. Rejected actions are never recorded, so a retried rejection is checked again. `expectedVersion` is optional; a mismatch returns 409 `VERSION_CONFLICT` with the room. Engine rejections return 422 with the engine's code. A missing or unknown `intent` on `POST /api/rooms` is 400 (it used to default to host).
- **Consequences:** The phone sends one id per tap and retries up to 3 times with the same id; it sends `expectedVersion` on the 5 phase-advancing host actions. In bot rooms a host action can get 409 when a bot moves first (check in P1.21).
- **Revisit when:** `/api/v1` is introduced (phase 2).
- **Links:** D-012, P1.07, P1.14, `src/lib/roomStore.ts`, `src/lib/roomService.ts`

## D-034 — Room expiry from the last real action

- **Status:** Proposed
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (phase 1 implementation); awaiting user acceptance
- **Context:** P1.15. Rooms never expired.
- **Decision:** `lastActionAt` (host, join or accepted action; never presence or timers) drives expiry; reads, actions, joins and the stage return 410 `ROOM_EXPIRED` after the idle limit. Rooms without `lastActionAt` (created before this deploy) or with status `closed` count as expired. Hosting a room deletes up to 5 rooms idle for over a day (a `shortcut:` until a Vercel Schedule does it after the hosting move). Timeouts loop until nothing is due (max 10 steps).
- **Consequences:** The phone drops its session and shows "This room has ended"; the TV shows the same.
- **Revisit when:** Hosting moves (D-007): replace the sweep with an hourly Schedule.
- **Links:** D-018, P1.15

## D-035 — Shuffled content deck stored with the room

- **Status:** Proposed
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (phase 1 implementation); awaiting user acceptance
- **Context:** P1.11. Content was chosen by `(round-1) % len`, so every room's round 1 was the same.
- **Decision:** Each room stores `deck = { ids, cursor, seatOffset }` (in `modeState.__deck`). `START_MATCH` clears it and the first draw builds it, so a rematch reshuffles. An exhausted deck reshuffles without repeating the last item back to back. Ids no longer in the active catalog are skipped. Jury modes start the hot seat at a random seat.
- **Consequences:** The content snapshot at match start (ARCHITECTURE "Engine changes") is still to do (P2.13).
- **Revisit when:** P2.13 snapshots content into the room.
- **Links:** D-017, P1.11

## D-036 — One strike-threshold limit in code (1–5)

- **Status:** Proposed
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (phase 1 implementation); awaiting user acceptance
- **Context:** P1.04. Room creation, the studio, `CONFIGURE_ROOM` and Pass & Play each had their own limit (99, 10, 5).
- **Decision:** `src/lib/gameLimits.ts` holds `STRIKE_THRESHOLD { min 1, max 5, default 3 }` and `clampStrikeThreshold()`; every writer and picker uses it. The studio loses its "∞ CASUAL" option. The schema ranges are unchanged until the user confirms P1.20.
- **Consequences:** A stored global above 5 creates rooms at 5.
- **Revisit when:** G-003 is decided.
- **Links:** G-003, P1.04, P1.20

---

# Game rules, content and safety (G)

All G entries marked "current behaviour" describe the code at commit `86de750`. Linked modes are the 7 multi-phone modes in `src/lib/roomEngine.ts`; Pass & Play is the one-phone game in `src/components/PlayerDeviceFrame.tsx`.

## G-001 — Core loop: strike, safe forfeit, next round

- **Status:** Accepted — current behaviour
- **Date:** 2026-11-27
- **Decided by:** current code (recorded by agent)
- **Context:** The heart of every mode.
- **Decision:**
  - The host picks one mode in the lobby (`CONFIGURE_ROOM`); every round of the match uses that mode. `RETURN_TO_LOBBY` is the only way to switch.
  - A failed round calls `triggerStrikeForfeit`: each failing player gets +1 strike (capped at the threshold), anyone reaching the threshold is eliminated, the room enters `forfeit` with one random safe forfeit from the pool (`src/lib/roomEngine.ts:454-501`).
  - `RESOLVE_FORFEIT` ends the forfeit and deals the next round, or ends the match (G-002). A round with no strike deals the next round directly.
  - Eliminated players become "GHOST" in the heckle feed and can still send heckles (`GHOST_HECKLE`, `src/lib/roomEngine.ts:1119`).
- **Consequences:** Known bugs today: confirming a reveal twice adds two strikes; a late jury vote after the verdict adds an extra strike; eliminated players can still act in some phases (`src/lib/roomEngine.test.ts:358-384`). The target is "eliminated players may only heckle" (ARCHITECTURE action table).
- **Revisit when:** Multi-mode matches (a mix of modes per match) are wanted.
- **Links:** `src/lib/roomEngine.ts:1173` (`RESOLVE_FORFEIT`), `src/lib/roomEngine.ts:1441` (`CONFIRM_ROUND_OUTCOME`)

## G-002 — Elimination and victory: last player standing

- **Status:** Accepted — current behaviour
- **Date:** 2026-11-27
- **Decided by:** current code (recorded by agent)
- **Context:** How a match ends.
- **Decision:**
  - A player is eliminated when their strikes reach the room's threshold (`src/lib/roomEngine.ts:474-475`).
  - When a forfeit resolves and 1 or fewer players are left alive, the room goes to `victory` (`src/lib/roomEngine.ts:1177`).
  - The winner is the survivor; if several survive, the highest score. If everyone was eliminated in the same round, the winner is the player with the fewest strikes, then the highest score (`src/components/LinkedPartyViews.tsx:494-498`).
  - The "Hall of Shame" lists players by most strikes first; the top non-winner is "CHIEF OLODO".
  - Points never decide a winner on their own; they only break ties (G-006).
  - Pass & Play Word Chain ends the same way (`src/components/PlayerDeviceFrame.tsx:449`).
- **Consequences:** Modes that strike several players at once (Hivemind, Fib & Flame, Fake Olodo) can eliminate everyone in one round. That case is untested.
- **Revisit when:** A points-based win or a round limit is wanted.
- **Links:** G-003, G-005

## G-003 — Strike threshold limits

- **Status:** Proposed — needs decision (the code contradicts itself)
- **Date:** 2026-11-27
- **Decided by:** agent (options); the user decides
- **Context:** The default is 3 everywhere, but the allowed range differs by place:
  - `GameMechanics.defaultStrikeThreshold`: 1–99, default 3 (`src/globals/GameMechanics.ts:77-83`). The studio save clamps to 1–99 too (`src/app/(frontend)/actions.ts:351`).
  - `party-rooms.strikeThreshold`: 1–10, default 3 (`src/collections/PartyRooms.ts:71-77`).
  - `CONFIGURE_ROOM` clamps the host's choice to 1–5 (`src/lib/roomEngine.ts:1041`).
  - Pass & Play Word Chain offers 1–5 and clamps the default to 1–5 (`src/components/PlayerDeviceFrame.tsx:764`, `:817`).
  - Room creation copies the global default without clamping (`src/app/api/rooms/route.ts:81`), so a default above 10 would make room creation fail the collection's validation.
  - Pass & Play Prompt Deck shows a hard-coded threshold of 3 and never eliminates (`src/components/PlayerDeviceFrame.tsx:726`).
- **Decision (options):**
  - **A. 1–5 everywhere, default 3** (recommended: matches both player UIs). Global max 5, collection max 5, one shared constant.
  - **B. 1–10 everywhere, default 3.** UIs grow to 10 choices.
  - **C. Keep the wide admin range** and clamp at room creation. Leaves a setting that does nothing above 5.
  - Separately: should Prompt Deck use the chosen threshold and eliminate players like Word Chain?
- **Consequences:** Any option needs one constant shared by the global, the collection, the engine and the UI, and a check of the stored global value before tightening its max (schema safety).
- **Revisit when:** The user decides; record the outcome as a new G entry that supersedes this one.
- **Links:** G-002, G-004

## G-004 — Pass & Play rules

- **Status:** Accepted — current behaviour
- **Date:** 2026-11-27
- **Decided by:** current code (recorded by agent)
- **Context:** The one-phone game, played offline-style in React state today.
- **Decision:**
  - **Word Chain:** players are typed in (2 or more); the phone passes clockwise. Each turn shows a stem ("SAY A WORD STARTING WITH… STR-"; "Any dictionary word. No repeats!"). The timer is the stem's `timerSeconds` (3–15, default 5). The group judges aloud and the player taps VALID to pass; if the timer hits zero, that player takes a strike. Strike threshold 1–5 (G-003). Stem difficulty: easy = easy stems, hard = hard stems, medium = everything except easy (falls back to all active stems if none match). Eliminated players are skipped; the last survivor wins.
  - **Prompt Deck:** active prompts filtered by the chosen categories (Quick Fire, Brainstorms, Under Pressure, No Mercy, Social Skills). Optional timer of `quickFireSeconds` (default 5), pausable. The group picks "Who failed?" to assign a strike. No elimination; the failure screen always shows a threshold of 3.
  - Every strike shows a safe forfeit with reroll and a "Skip Forfeit (Safe Play)" link (G-014).
- **Consequences:** The timer drifts (interval-based). The rules move into a pure reducer with a deadline timer and saved state (ARCHITECTURE "Client architecture"); keep these rules unless a new G entry changes them.
- **Revisit when:** The Pass & Play reducer is built, or G-003 is decided.
- **Links:** `src/components/PlayerDeviceFrame.tsx:381-509`, `:749-867`, `:988-1268`

## G-005 — Who gets the strike in each linked mode

- **Status:** Accepted — current behaviour
- **Date:** 2026-11-27
- **Decided by:** current code (recorded by agent)
- **Context:** Strikes are the only thing that eliminates players, so these rules are the game.
- **Decision:**

| Mode | Who gets the strike | Where |
| --- | --- | --- |
| Fake Olodo | One random alive player is the impostor; everyone else sees the secret word, the impostor sees 4 options (secret plus decoys). Clues, then a vote (ties go to the first target counted; no votes accuses the first alive player). **Innocent accused:** every player who voted for that innocent (or, if none did, all non-impostors). **Impostor accused:** Last Stand (12s). Correct guess (case-insensitive exact match): the *first* player who voted for the impostor, one player only. Wrong guess, timeout or host skip: the impostor. | `roomEngine.ts:617-646`, `:1228-1248`, `:960-966` |
| Bomb Link | Whoever holds the bomb when the fuse ends (or when the host skips an AFK phase). | `roomEngine.ts:917-927`, `:1110` |
| Hivemind | Everyone outside the safe cluster(s), plus anyone who did not answer. If no two players matched, everyone. If everyone matched, nobody (G-008). | `roomEngine.ts:503-556` |
| Fib & Flame | Every alive player with the lowest round score. Nobody if all players tie above 0; everyone if all score 0. | `roomEngine.ts:588-615` |
| Crossfire | A misfire (tapping a tile that matches no active directive) strikes the tapper at once. At timeout, *one* player: the first holder of an unresolved directive. Clearing everything means no strike. | `roomEngine.ts:1365-1374`, `:969-981` |
| Word Chain + Jury | The hot-seat player, when STRIKE votes reach the required count (G-007), at timeout, or when the host skips. | `roomEngine.ts:1428-1435`, `:983-992` |
| Prompt Deck + Jury | Same as Word Chain + Jury. | same |

- **Consequences:** Strikes in Fake Olodo, Hivemind and Fib & Flame apply only when a seat sends `CONFIRM_ROUND_OUTCOME` (any seat today; target: host with `expectedVersion`). Known bugs: a non-host can open voting early and rewind a Last Stand, the hot-seat player can vote on their own jury, a player can tap a tile that is not on their console, and Fib & Flame option IDs (`opt_<playerId>`, `opt_truth`) reveal authors and the truth (`roomEngine.test.ts:348-405`).
- **Revisit when:** Any mode is rebalanced; add a new G entry per change.
- **Links:** `src/lib/roomEngine.ts:212` (`dealModeRound`), G-006

## G-006 — Scoring values per mode

- **Status:** Accepted — current behaviour (all values checked in code)
- **Date:** 2026-11-27
- **Decided by:** current code (recorded by agent)
- **Context:** Points show on phones and the TV and break ties at victory (G-002).
- **Decision:**

| Mode | Points | Where |
| --- | --- | --- |
| Fib & Flame | +150 to a voter who picks the truth; +100 to a bluff's author for each vote from another player | `roomEngine.ts:597`, `:599` |
| Fake Olodo | +200 to the impostor when an innocent is accused; +250 to the impostor for a correct Last Stand guess | `roomEngine.ts:643`, `:1241` |
| Bomb Link | +40 to the thrower per pass | `roomEngine.ts:1279` |
| Crossfire | +60 to the tapper per cleared directive; +100 to every non-eliminated player when all are cleared | `roomEngine.ts:1378`, `:1387` |
| Word Chain + Jury, Prompt Deck + Jury | +75 to the hot-seat player on a VALID verdict | `roomEngine.ts:1424` |
| Hivemind | No points | — |

- **Consequences:** Scores reset at `START_MATCH`. Pass & Play keeps no points (its "scores" are strike counts).
- **Revisit when:** Points start deciding winners, or a mode feels unbalanced.
- **Links:** G-002, G-005

## G-007 — Jury consensus modes and required votes

- **Status:** Accepted — current behaviour
- **Date:** 2026-11-27
- **Decided by:** current code (recorded by agent)
- **Context:** Jury modes and Bomb Link cap calls need a vote count. Operators pick the mode in `GameMechanics.juryConsensusMode` (`src/globals/GameMechanics.ts:93-102`).
- **Decision:** With `n` = alive players minus one (the jury pool), `requiredJuryVotes` (`src/lib/roomEngine.ts:997-1001`) is:
  - `n ≤ 1`: 1 vote.
  - `two_votes` ("2-Vote Fast Consensus"): `min(2, n)`.
  - `majority` ("50% Majority Consensus", the default): `max(1, ceil(n / 2))`, so half the jury is enough (a 2–2 split decides for whichever side reaches 2 first).
  - `host_override` ("Host Final Call"): the host's verdict alone decides (`roomEngine.ts:1417-1420`); other voters use the majority formula.
  - The VALID count is checked before the STRIKE count, and voters can change their vote.
  - Bomb Link cap calls use the same formula (`roomEngine.ts:1291`), so `host_override` behaves like `majority` there.
- **Consequences:** The jury pool counts the hot-seat player's own vote today (known bug).
- **Revisit when:** Juries feel too easy or too slow.
- **Links:** G-005, G-009

## G-008 — Hivemind answer matching

- **Status:** Accepted — current behaviour
- **Date:** 2026-11-27
- **Decided by:** current code (recorded by agent)
- **Context:** Players must type the same answer as the majority; matching decides strikes.
- **Decision:**
  - `normalizeAnswer` lowercases, strips every character that is not `a-z` or `0-9`, then strips one trailing `s` (`src/lib/roomEngine.ts:195-200`). If nothing is left, the lowercased raw text is the key.
  - Answers with the same key form a cluster. Safe clusters: all of them if everyone matched; otherwise every cluster of size 2 or more that equals the largest cluster size (ties are all safe) (`roomEngine.ts:503-556`).
  - Answers are up to 32 characters, pass the profanity filter, and can be changed until the reveal.
  - Fib & Flame uses the same normalisation to reject a bluff that equals the truth (`roomEngine.ts:1324-1330`).
- **Consequences:** "Apples" matches "apple", but "mangoes" does not match "mango". Accented letters are dropped ("café" becomes "caf"), and answers in non-Latin scripts are compared as typed. Diacritics in Yoruba, Igbo or Hausa words are stripped.
- **Revisit when:** Players report "same answer, different spelling" losses.
- **Links:** G-005

## G-009 — Bomb Link fuse and cap calls

- **Status:** Accepted — current behaviour
- **Date:** 2026-11-27
- **Decided by:** current code (recorded by agent)
- **Context:** The hot-potato mode.
- **Decision:**
  - A random alive player starts with the bomb. The fuse is a random length between `max(12, bombMinFuseSeconds)` and `max(min + 5, bombMaxFuseSeconds)` seconds (`src/lib/roomEngine.ts:271-273`). With the global's defaults (15 and 28) that is 15–28s. The global allows a minimum of 10–30 and a maximum of 15–60 (`src/globals/GameMechanics.ts:61-75`); the engine raises any minimum below 12.
  - The holder shouts an answer and flings the bomb to another alive player. A typed word (up to 32 characters) is optional; a word already used this round (case-insensitive) is rejected.
  - After a pass, players can call "cap" (a bad answer). When cap calls reach the required votes (G-007), the bomb bounces back to the previous holder and the fuse loses 3s, never below 3.5s left (`roomEngine.ts:1284-1303`).
  - Phones see an urgency level, never the fuse end time: steady, hot under 11s, critical under 5.5s (`roomEngine.ts:1532-1533`).
- **Consequences:** The fallback defaults in `src/lib/catalog.ts:23` (minimum 16) differ from the global's (15). Today anyone can call cap, including the previous holder (target: alive, not the previous holder).
- **Revisit when:** Fuse feel is tuned, or urgency becomes timed state (D-010).
- **Links:** G-005, G-006, G-010

## G-010 — Phase timers

- **Status:** Accepted — current behaviour
- **Date:** 2026-11-27
- **Decided by:** current code (recorded by agent)
- **Context:** Timers live in three places: the `GameMechanics` global, per-pack or per-stem `timerSeconds`, and constants in the engine.
- **Decision:**

| Phase | Length | Where |
| --- | --- | --- |
| Fake Olodo clue circle | Pack `timerSeconds` (4–90, default 20; built-in fallback pack 45) | `roomEngine.ts:263` |
| Fake Olodo voting | 16s after all clues or early opening; 15s after a clue timeout or host skip | `roomEngine.ts:720`, `:951`, `:1202`, `:1211` |
| Fake Olodo Last Stand | 12s | `roomEngine.ts:629` |
| Bomb Link fuse | 15–28s by default (G-009) | `roomEngine.ts:271-273` |
| Hivemind input | `max(6, pack timerSeconds or hivemindSeconds)` + 4s grace | `roomEngine.ts:298`, `:311` |
| Fib & Flame writing | `max(15, bluffInputSeconds)`; default 20s | `roomEngine.ts:333` |
| Fib & Flame voting | 16s | `roomEngine.ts:585` |
| Crossfire | `max(18, pack timerSeconds or 20)` | `roomEngine.ts:407` |
| Word Chain + Jury | `max(6, stem timerSeconds + 3)`; default 8s | `roomEngine.ts:429` |
| Prompt Deck + Jury | `max(8, quickFireSeconds + 5)`; default 10s | `roomEngine.ts:450` |
| Pass & Play Word Chain | Stem `timerSeconds` (3–15, default 5) | `PlayerDeviceFrame.tsx:696-698` |
| Pass & Play Prompt Deck | `quickFireSeconds` (3–15, default 5), optional | `PlayerDeviceFrame.tsx:711` |

- **Consequences:** `socialSkillsSeconds` and `multiAnswerSeconds` in the global are not used by any game. `hivemindSeconds` defaults to 6 in the global but 7 in the code fallback (`src/lib/catalog.ts:22`). Timers advance lazily, one phase per request today (D-018).
- **Revisit when:** Timers are tuned; prefer moving engine constants into the global so operators can change them.
- **Links:** `src/globals/GameMechanics.ts:20-75`, D-018

## G-011 — Room codes

- **Status:** Accepted — current behaviour
- **Date:** 2026-11-27
- **Decided by:** current code (recorded by agent)
- **Context:** Players type the code shown on the host's phone or TV.
- **Decision:** 4 characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (32 symbols; no I, O, 0 or 1), chosen with a cryptographic random source (`src/lib/roomEngine.ts:16`, `:37-43`). Creation checks up to 5 codes for a clash (`src/app/api/rooms/route.ts:62`). Joining strips non-alphanumerics, uppercases and accepts 4–6 characters; the collection allows 4–6 (`src/collections/PartyRooms.ts:26-33`).
- **Consequences:** After 5 clashes the last code is used unchecked and creation can fail on the unique index. Typing O or 1 never matches; the join form does not map look-alikes. Future format: D-019.
- **Revisit when:** D-019's 5-character trigger.
- **Links:** D-019

## G-012 — Joining a room: 2 to 10 devices, nicknames

- **Status:** Accepted — current behaviour
- **Date:** 2026-11-27
- **Decided by:** current code (recorded by agent)
- **Context:** The rules copy promises "link 2–10 phones" (`src/components/PlayerDeviceFrame.tsx:546`, `:1443`).
- **Decision:** `GameMechanics.maxPartyDevices` defaults to 10 (allowed 2–12, `src/globals/GameMechanics.ts:85-91`). A join is refused with 409 when the room is full (`src/app/api/rooms/route.ts:168`). `START_MATCH` needs at least 2 seats (`src/lib/roomEngine.ts:1133`). Bots count toward both limits. Nicknames are 1–18 characters after the profanity filter; a duplicate name gets the seat number appended. Joining is allowed in any phase today (target: lobby only, D-019).
- **Consequences:** If an operator raises the limit to 11 or 12, the "2–10" copy becomes wrong. The TV is not a seat today.
- **Revisit when:** The device limit or the copy changes.
- **Links:** G-018

## G-013 — Host failover timing

- **Status:** Accepted — current behaviour (D-018 plans different numbers)
- **Date:** 2026-11-27
- **Decided by:** current code (recorded by agent)
- **Context:** A party must not stall when the host's phone sleeps.
- **Decision:** If the human host has not been seen for more than 18s, the first other human seen within the last 12s becomes host, with a "PROMOTED TO HOST" feed event (`src/lib/roomEngine.ts:891-906`). Any player action counts as being seen.
- **Consequences:** D-018's target is 20s / 10s, promoting the most recently seen human. When that lands, add a G entry that supersedes this one.
- **Revisit when:** D-018 is implemented.
- **Links:** D-018

## G-014 — Safe-play policy

- **Status:** Accepted — current behaviour
- **Date:** 2026-11-27
- **Decided by:** current code (recorded by agent); the product's stated values
- **Context:** Forfeits are the penalty, and party games can slide into peer pressure.
- **Decision:**
  - Every forfeit is voluntary. Pass & Play offers "Skip Forfeit (Safe Play)" (`src/components/PlayerDeviceFrame.tsx:1337`); linked rooms end a forfeit with `RESOLVE_FORFEIT` without any proof.
  - Forfeits come only from the operator-managed `GameMechanics.safeForfeits` pool (fallback: four harmless acting prompts in `src/lib/catalog.ts:32-37`), with rerolls.
  - The "Safe-Play Code of Honor" copy says: every forfeit is 100% voluntary; no powder, mess or property damage; "Never pressure anyone to drink" (`src/components/PlayerDeviceFrame.tsx:1466-1476`). This is the game's only mention of alcohol.
- **Consequences:** No forfeit may involve alcohol, food dares, injury, mess, property or anyone outside the group. `strictSafePlayMode` is forced on by the studio save (`src/app/(frontend)/actions.ts:360`) but no game code reads it; `enableForfeitRandomizer` is not enforced (rerolls always work). Store age-rating questionnaires must be answered with the alcohol line in mind (G-020).
- **Revisit when:** Forfeit content is reviewed before launch, or a forfeit type beyond acting prompts is proposed.
- **Links:** `src/globals/GameMechanics.ts:119-133`, G-020

## G-015 — Profanity filter

- **Status:** Accepted — current behaviour (a placeholder, not launch-ready)
- **Date:** 2026-11-27
- **Decided by:** current code (recorded by agent)
- **Context:** Players type names, clues, bluffs and heckles that everyone sees, including on a TV.
- **Decision:** `sanitizeSafeText` collapses whitespace, trims to a maximum length, and replaces five whole words, case-insensitive (`idiot`, `stupid`, `hate`, `kill`, `slur`), with "olodo" (`src/lib/roomEngine.ts:26-35`). It runs on nicknames (18), clues (42), bomb words (32), Hivemind answers (32), bluffs (60), jury claims (48), hype (24) and heckles (26). Pass & Play names are local and unfiltered.
- **Consequences:** It catches no real slurs ("slur" is a literal placeholder), no Pidgin, Yoruba, Igbo or Hausa insults, and no spelling tricks. Replacing insults with "olodo" fits the game's teasing tone (G-019).
- **Revisit when:** Before public launch (phase 3): choose a real word list or moderation service and record it as a new G entry.
- **Links:** G-019

## G-016 — Word Chain is honour-based; no dictionary check

- **Status:** Proposed — needs decision (current behaviour is honour-based)
- **Date:** 2026-11-27
- **Decided by:** agent (options); the user decides
- **Context:** Pass & Play says "Any dictionary word. No repeats!" but nothing checks the word: the group judges and the player taps VALID (`src/components/PlayerDeviceFrame.tsx:1093`). Word Chain + Jury relies on the jury vote. `src/lib/stemDictionary.ts` is only used to check stem density (G-017), not players' words.
- **Decision (options):**
  - **A. Keep honour-based** (recommended): matches golden rule 01 "THE GROUP IS THE JUDGE", works offline, allows slang and local words.
  - **B. Optional "dictionary referee"** toggle that checks typed words against a bundled word list.
  - **C. Strict validation:** every word typed and checked. Slower play, and English-only lists reject Nigerian Pidgin and local words.
- **Consequences:** B or C needs a licensed word list, typed input on every turn, and repeat tracking in Pass & Play (repeats are not tracked today).
- **Revisit when:** The user decides, or players ask for a referee.
- **Links:** G-004, G-017

## G-017 — Stem density: at least 30 common words

- **Status:** Accepted — current behaviour
- **Date:** 2026-11-27
- **Decided by:** current code (recorded by agent)
- **Context:** A stem with too few words is unfair.
- **Decision:** A stem is 1–4 letters, uppercased. It is valid only if the built-in curated word bank holds at least 30 words starting with it (`src/lib/stemDictionary.ts:106-135`); the `stems` collection rejects anything less and fills `validWordCount` and `sampleWords` (`src/collections/Stems.ts:23-71`). The bank covers 14 stems (STR, PRO, CHA, DW, SCR, BL, CH, BR, TR, SH, PL, GL, THR, SPR).
- **Consequences:** Stems outside the bank cannot be added. The DW list reaches 30 only with rare or made-up forms (for example "dwindlement", "dwelt-in"), so DW is harder than its count suggests.
- **Revisit when:** New stems are needed, or G-016 brings in a real word list.
- **Links:** G-016

## G-018 — Bots: demo or launch feature

- **Status:** Proposed — needs decision
- **Date:** 2026-11-27
- **Decided by:** agent (options); the user decides
- **Context:** The host can add bots ("+ ADD AI/SEAT", `ADD_DEMO_BOT`, `src/lib/roomEngine.ts:1047-1073`), named Tobi, Sarah, Kwame, Maya, Zainab, Chidi, Amina or Kofi. They act on every request (`stepAiBots`, `roomEngine.ts:683-881`). **They cheat:** they read hidden server state. Innocent bots vote for the real impostor 65% of the time; Crossfire bots only tap correct tiles and never misfire; jury bots always vote VALID; Hivemind bots pick the first suggestion 72% of the time; a Word Chain bot claims a made-up word. Bots get a seat secret, count toward the device limit and the 2-seat minimum (one human plus one bot can start a match), and can be added in any phase.
- **Decision (options):**
  - **A. Demo only** (recommended for launch): bots exist only in `/studio/lab` or behind a practice flag; no secrets minted for them (D-016).
  - **B. Launch feature:** fair bots that see only their own projected view, with clear "BOT" labels, lobby-only adding and a cap per room.
  - **C. Remove bots.**
- **Consequences:** A or C changes what a lone player sees. B is real design and test work per mode.
- **Revisit when:** The user decides, or solo play is requested.
- **Links:** D-016, G-012

## G-019 — Content tone: West African / Nigerian party humour

- **Status:** Accepted — current behaviour
- **Date:** 2026-11-27
- **Decided by:** product direction (recorded by agent)
- **Context:** "Olodo" is Nigerian (Yoruba) slang for a dunce or dullard, as used by the project brief; the game calls a struck-out player "officially an Olodo" (`src/components/PlayerDeviceFrame.tsx:1322`).
- **Decision:** English UI with loud, all-caps arcade copy ("OLODO ALERT", "CHIEF OLODO", "PURE CAP!"). Content and fallbacks draw on West African and Nigerian life: jollof, suya, plantain, pounded yam, amala, Lagos, Accra, Nairobi; bot names mix Nigerian, Ghanaian and other names. Teasing is about choking on a turn, never about who someone is. Word games use English stems (G-017).
- **Consequences:** New content keeps this voice. Insults get filtered to "olodo" (G-015). Local-language words need care in matching (G-008) and dictionaries (G-016).
- **Revisit when:** Expanding to another market or language.
- **Links:** G-015, G-020

## G-020 — Audience and age rating

- **Status:** Proposed — needs decision
- **Date:** 2026-11-27
- **Decided by:** agent (options); the user decides
- **Context:** There is no age gate. The only alcohol mention is a safety rule (G-014). Both stores ask an age-rating questionnaire, and the privacy policy depends on whether children are an audience.
- **Decision (options):**
  - **A. Teens and adults (not aimed at children):** keep content free of alcohol, sex and violence; answer the questionnaires honestly about the alcohol safety line.
  - **B. Adults only (17+/18+):** allows edgier "No Mercy" content; may need an age prompt and narrows reach.
  - Not recommended: targeting children, which brings extra legal duties for data and ads.
- **Consequences:** Decides content review rules, the privacy policy (phase 3) and the store questionnaires (phase 4).
- **Revisit when:** Before writing the privacy policy and terms (phase 3).
- **Links:** G-014, G-019, [ARCHITECTURE.md](ARCHITECTURE.md) "Store review"

## G-021 — Host failover: 20 s without a heartbeat

- **Status:** Proposed
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (phase 1 implementation); awaiting user acceptance
- **Context:** P1.02. Polls never saved `lastSeenAt`, so the host role moved about 18 s into a game.
- **Decision:** A state read saves `lastSeenAt` when it is 5 s or more old (without bumping `version`; a conflicting presence write is dropped). TV stage reads do not count as presence. After 20 s without a host heartbeat, the host role moves to the human seat seen most recently within the last 10 s.
- **Supersedes:** G-013's timing.
- **Revisit when:** Field tests on Nigerian mobile networks (P1.21 and later).
- **Links:** G-013, P1.02

## G-022 — Play rules tightened in phase 1

- **Status:** Proposed
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (phase 1 implementation); awaiting user acceptance
- **Context:** P1.06, P1.09, P1.10 closed exploits by changing what players may do.
- **Decision:**
  - Strikes apply once per outcome; no gameplay actions during a forfeit.
  - Only the host confirms a round outcome; the host or a failing seat rerolls or resolves the forfeit.
  - `CAST_VOTE`: no voting for yourself or for an eliminated player.
  - `SUBMIT_CLUE`: only the current speaker, once.
  - `OPEN_VOTING`: host only, during the clue circle.
  - Jury: the hot-seat player cannot vote on their own claim; only they can `CLAIM_SPOKEN`.
  - `CALL_CAP`: not by the previous holder.
  - Crossfire: you can only tap a tile on your own console.
  - `ADD_DEMO_BOT`: lobby only (updates G-018).
  - Eliminated players can heckle and, if host, still run the room (D-031).
- **Consequences:** Buttons that a seat can no longer use still show in the UI and now return an error (P1.25).
- **Revisit when:** Playtests show a rule feels wrong.
- **Links:** G-001, G-005, G-007, G-009, G-018, D-031

## D-037 — TV viewer tokens and room lock

- **Status:** Proposed
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (phase 1 wave 2); awaiting user acceptance
- **Context:** P1.08. The stage route had no auth and the TV attached to the newest room.
- **Decision:** Anyone who knows a room code can mint a viewer token (max 2 per room, 409 `VIEWER_LIMIT`); only the hash is stored. The host can remove a viewer (any status) and toggle the room lock (lobby only); the lock survives `RETURN_TO_LOBBY`. The TV keeps its token in `localStorage` as `olodo.viewer.<CODE>` and does not auto-reconnect after removal. New error codes: `ROOM_LOCKED`, `VIEWER_LIMIT` (add to the API contract in ARCHITECTURE).
- **Revisit when:** A room code leaks, or moving to the `/api/v1` contract (phase 2).
- **Links:** P1.08

## D-038 — One action rule table shared by engine and UI

- **Status:** Proposed
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (phase 1 wave 2); awaiting user acceptance
- **Context:** P1.25. The UI showed buttons the engine rejected.
- **Decision:** `ACTION_RULES` and `canSeatAct` live in `src/lib/actionRules.ts` (pure, no node imports). Change rules only there. `MECHANIC_LIMITS` in `gameLimits.ts` is the single source for studio timer ranges; the Payload schema is aligned after user confirmation.
- **Revisit when:** The schema is changed (P1.20).
- **Links:** P1.08

## G-023 — Bots, empty forfeits and late jury votes

- **Status:** Proposed
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (phase 1 wave 2); awaiting user acceptance
- **Context:** P1.16, P1.22, P1.24.
- **Decision:** Bots vote at random and keep only role knowledge. Crossfire bots tap random own tiles and can take strikes. When every failing seat has left, the next round is dealt with no strike, or the match ends as `victory` with fewer than 2 players left. `JURY_VERDICT` must carry the current `round`, else `PHASE_MISMATCH`.
- **Revisit when:** P3.01 decides whether bots stay.
- **Links:** P1.08

## G-024 — Removing a key seat mid-round

- **Status:** Proposed
- **Date:** 2026-11-27
- **Decided by:** agent recommendation (P1.23); awaiting user acceptance
- **Context:** Removing the speaker, bomb holder, impostor or hot seat stalled the round.
- **Decision:** Fewer than 2 seats left ends the match as victory. Otherwise, with no strike: impostor gone → new round; other Fake Olodo seat → their input is dropped and the turn moves on; bomb holder → bomb goes to the previous holder or next seat (fuse at least 3.5 s); Hivemind and Fib & Flame → their entries are dropped and the phase advances when everyone left is done; Crossfire active board → fresh board; jury hot seat → next seat with the same challenge (at least 8 s).
- **Revisit when:** Playtests show a mode feels unfair after someone leaves.
- **Links:** P1.23, P1.22, G-023

## D-039 — Neon project on a direct account, in aws-us-east-1

- **Status:** Accepted
- **Date:** 2026-12-05
- **Decided by:** the user (chat, 2026-12-05)
- **Context:** Phase 2 needs Postgres (D-007). ACCOUNTS.md had recommended creating Neon through the Vercel Marketplace.
- **Decision:** The user had the project created directly on Neon in org `org-billowing-heart-50175972` under `justjokinglabs@gmail.com`, which is the only account for this project's cloud services. Region AWS US East (N. Virginia) `aws-us-east-1`, Free plan for now. Project id `holy-union-59247842`.
- **Consequences:** Vercel must be connected to this existing Neon project (the Neon-managed integration or env vars), not a new Marketplace database. Restore history is 6 hours until the plan is upgraded (D-026). Vercel functions should use region `iad1`.
- **Revisit when:** The Vercel project is created (P2.07) or real data lands (upgrade the plan).
- **Links:** D-007, D-026, P2.01, P2.07, ACCOUNTS.md "Neon Postgres"

## D-040 — Phase 2 code on a branch until the content export; media straight from Blob

- **Status:** Proposed
- **Date:** 2026-12-05
- **Decided by:** agent recommendation (P2.02); awaiting user acceptance
- **Context:** P2.02 removes `buildFigmaConfig()`, so code after it no longer runs on Figma Make. The content still lives only in Figma's database (P0.07 not done), and how code reaches the Figma Make file is unknown.
- **Decision:**
  - Phase 2 code lives on branch `phase2-hosting-move`. `main` stays Figma-compatible and is tagged locally as `figma-final` (`0cf56d9`). Merge the branch into `main` only after P0.07 is done and the user says so.
  - Media is served straight from the public Vercel Blob URL (`disablePayloadAccessControl: true`), since media is publicly readable; Next optimizes it through `images.remotePatterns` for `*.public.blob.vercel-storage.com`.
  - No image transformer: Payload 4 removed the `sharp` option and Figma had no resizing either.
  - Admins use Payload's own email and password auth now that Figma SSO is gone (P2.09 adds roles and the audit log).
- **Consequences:** Two lines of history until the merge. Cache headers in `Media.upload.modifyResponseHeaders` no longer apply (Blob sets its own). `Admins.access.create` is `() => false`; check in P2.03 that the create-first-user screen still works.
- **Revisit when:** P0.07 is done (merge the branch), or image sizes are needed (add `@payloadcms/transformer-sharp`).
- **Links:** D-007, D-039, P0.07, P2.02, P2.03, P2.09

## D-041 — Local development on a Neon dev branch until Docker is installed

- **Status:** Accepted
- **Date:** 2026-12-05
- **Decided by:** the user (chat, 2026-12-05: Docker first, then "Neon dev branch for now" once Docker turned out not to be installed)
- **Context:** P2.03 planned Docker Postgres for local work. Docker is not installed on this machine.
- **Decision:** Local work uses the Neon branch `dev` (`br-orange-cloud-bb21ycdw`) of project `holy-union-59247842`. `docker-compose.yml` stays (Postgres 18, the Neon major version) for when Docker is installed. Never point local work at the Neon `main` branch.
- **Consequences:** Local work needs network access and the Neon sign-in. The `dev` branch has no expiry (no `neon.ts` TTL); reset it from `main` when it drifts.
- **Revisit when:** Docker Desktop is installed.
- **Links:** P2.03, D-039, D-040

## D-042 — Agent rules rewritten for the Vercel + Neon platform

- **Status:** Proposed
- **Date:** 2026-12-05
- **Decided by:** agent (P2.04, which PLAN requires); awaiting user acceptance
- **Context:** `AGENTS.md` held Figma Make's generated rules, and AGENT_RULES §6.6 and §8 forbade running the app or changing the Payload config outside Figma Make. After P2.02 and P2.03 those rules no longer match the code.
- **Decision:** On branch `phase2-hosting-move`, `AGENTS.md` keeps its "Start here" block and replaces the Figma section with short platform rules (layout, migrations with `push: false`, schema safety, access, secrets, media, styling). AGENT_RULES §6.6 now allows local runs against a Neon `dev` branch or Docker, never Neon `main`; §8 lists the new platform constraints. Schema safety and the ban on hand-edited generated files carry over unchanged.
- **Consequences:** `AGENTS.md` shrank from about 25.8 KB to about 4.5 KB, under Antigravity's 24 KB rule limit. `main` keeps the Figma rules until the branch is merged (D-040).
- **Revisit when:** The branch is merged, or Vercel deploys start (P2.07).
- **Links:** D-007, D-040, D-041, P2.04, AGENT_RULES §0, §6, §8

## D-043 — Drafts on content: published-only reads, studio saves publish

- **Status:** Accepted
- **Date:** 2026-12-05
- **Decided by:** agent design in P2.05. The user said yes in chat on 2026-12-05 ("Yes, apply it") to the drafts migration, whose question described the dropped NOT NULL constraints and studio saves publishing.
- **Context:** P2.05 turns on drafts for prompts, stems, party packs and game mechanics. Payload's `_status` field defaults to `draft`, a never-published draft lives in the main table, and `find` does not filter on `_status`. With drafts on, Payload's Postgres adapter also drops NOT NULL from every required column so drafts can be incomplete.
- **Decision:**
  - Prompts and stems: `read` is open to admins, and everyone else gets `{ _status: { equals: 'published' } }`. The trusted party-pack read in `serverCatalog.ts` (it uses `overrideAccess: true`, D-016) adds the same `where`. Globals need no filter: draft saves never touch the row the game reads.
  - Ops Studio server actions write `_status: 'published'`, so a studio save goes live at once as before. Drafts are an admin-panel feature.
  - `changesPublished()` in `src/hooks/revalidateCatalog.ts` skips revalidation for saves of never-published drafts. It fires on publish, published edits, unpublish and delete, and on the first draft save over a published doc (an extra but harmless revalidation).
  - `required` is enforced by Payload on publish, no longer by the database.
  - The migration does not backfill `_status` on existing rows (no database had content). The seed (P2.06) and the content import (P2.11) must write `_status: 'published'` (D-014).
- **Consequences:** Rows written outside Payload with no `_status` default to `draft` and stay hidden from the game. Audit logs record draft saves too.
- **Revisit when:** P2.22 moves content editing to the admin, or P2.23 trims `/studio`.
- **Links:** P2.05, D-014, D-016, `src/migrations/20261205_065749_drafts.ts`

## D-044 — Repo moves to the public justjokinglabs-stack/olodoo

- **Status:** Accepted
- **Date:** 2026-12-05
- **Decided by:** the user, in chat on 2026-12-05: gave the remote `https://github.com/justjokinglabs-stack/olodoo.git`, chose "Keep it public" after being told the rules required a private repo, and chose to push as `justjokinglabs-stack`.
- **Context:** D-002 kept the repo private at `Mupesa/Olodo` so seed files could hold secret answers (D-024). The project's cloud services use the lab account.
- **Decision:**
  - `origin` is `github.com/justjokinglabs-stack/olodoo`, which is public. The old remote is kept as `mupesa` and not pushed to.
  - Pushes use a repo-local credential helper that takes the `justjokinglabs-stack` token from `gh`. The machine's global git config and active gh account are left alone.
  - `main` and `phase2-hosting-move` were pushed on 2026-12-05. The history was scanned first: no secrets, and only `.env.example` (names only) among env files.
  - Secret answers are never committed. `/seed/` is git-ignored, and P0.09 decides where the content export lives.
- **Consequences:** Code, docs and commit author emails are public. Actions on standard runners is free for public repos. P0.07 step 4 no longer commits the export. AGENT_RULES §5.4 and §10.5, README, ACCOUNTS and ARCHITECTURE are updated.
- **Revisit when:** P0.09 is decided, or the repo moves to an organization.
- **Links:** D-002, D-024, P0.07, P0.09, P2.06, AGENT_RULES §5.4, §10.5

## D-045 — Roles and the append-only audit log: details beyond the plan

- **Status:** Proposed
- **Date:** 2026-12-05
- **Decided by:** agent design in P2.09; not yet reviewed by the user.
- **Context:** P2.09 gives the access matrix in PLAN.md. Building it raised cases the matrix does not cover.
- **Decision:**
  - `hasRole(...roles)` in `src/access/hasRole.ts` only reads `req.user`, so one function serves as collection, global and field access. A user from any collection other than `admins` never has a role.
  - Admins: everyone can read and update their own account (email, password), and admins can read and update every account. Only admins can create accounts, set `roles` or delete accounts, and an admin cannot delete their own account, so the last admin cannot remove themselves. The Admins list is hidden from editors and operators (`admin.hidden`); they reach their account through the account menu.
  - The first account, made on `/admin/create-first-user`, is always given `['admin']` by a field hook. The form still shows the Roles field with `editor`, but the hook overrides it.
  - `party-rooms` can be read by admins and operators, and nobody can create, edit or delete rooms through the API or admin. Rooms change only through the room engine (`overrideAccess`).
  - All signed-in roles see prompt and stem drafts. Media read stays public (media has no drafts).
  - Audit writes go through `writeAudit()` in `src/hooks/audit.ts`, in the caller's transaction. The old code swallowed audit errors, but in Postgres a failed statement aborts the transaction anyway. Now a change whose audit entry fails is rolled back with an error.
  - Deletes of prompts, stems, party packs and admins are logged, and so are admin creation and role changes (before and after). Every entry stores `actor` (relationship to admins), `actorEmail` (text) and the old `actorName`; signed-out writes (the first account, scripts) use `system`.
  - The trigger blocks `UPDATE`, `DELETE` and `TRUNCATE` on `audit_logs`, with one exception: an `UPDATE` that only sets `actor_id` to NULL. That is what the foreign key does when an admin is deleted; `actorEmail` still names them. The versions copy `_audit_logs_v` is not protected, because nothing reads it.
  - The Resend adapter is used only when `RESEND_API_KEY` is set. The sender comes from a new `EMAIL_FROM` env var, because no production domain exists yet (D-029). Without the key, Payload writes emails to the server log.
- **Consequences:** Audit entries written on any database are permanent, including test entries on the Neon `dev` branch. The app's database role owns the table and could still drop the trigger (P3.14).
- **Revisit when:** P2.22 (content editing in the admin), P3.14, or a fourth role is needed.
- **Links:** P2.09, P3.14, D-014, D-016, D-029, `src/migrations/20261205_073700_roles_audit.ts`

## D-046 — Live rooms in Postgres: details beyond the plan

- **Status:** Proposed
- **Date:** 2026-12-05
- **Decided by:** agent design in P2.10; not yet reviewed by the user.
- **Context:** P2.10 moves rooms from the `party-rooms` collection to plain `live_rooms` and `room_presence` tables (D-009). Building it raised choices the plan leaves open.
- **Decision:**
  - `postgresRoomRepo(pool, saveMatchSummary)` sends parameterised SQL through Payload's own `pg` pool (`payload.db.pool`), not `payload.db.drizzle`. The contract tests can then run it on a plain `pg` Pool without booting Payload. `pg` and `@types/pg` 8.20.0, the versions the Postgres adapter already pins, are now direct dev dependencies.
  - The tables are created by raw SQL in the migration and stay outside Payload's schema, so the drift check ignores them. `room_presence.code` references `live_rooms.code` with `ON DELETE CASCADE`.
  - `expires_at` is computed on every write from the last action and status (D-018 limits, now in `roomStore.ts`), and a request after it gets 410. The sweep deletes rooms that expired over a day ago (still 5 per new room until P2.07).
  - Presence: a poll at least 5 s after a seat was last seen upserts `room_presence`, outside the compare-and-set, so it never conflicts and never bumps `version`. Reads merge it into `players[].lastSeenAt` (the later time wins), which is what host failover reads.
  - Match summaries: the first save that moves a room into `victory` writes one, after the room is saved. A failed summary is logged and does not fail the player's tap. `playerCount` counts seats at the end of the match. The winner rule copies the victory screen's. A new `matchStartedAt` on the room gives the start time, and `ENGINE_VERSION = 1` in `roomEngine.ts` is the engine version.
  - `serializeRoomForDb` and `hydrateRoomDoc` are deleted (the room is stored as JSON). Their round-trip test became a JSON round-trip test on a started room.
  - `/studio` lists unexpired rooms from `live_rooms` and selects only code, status, mode, player count, round and update time.
  - CI runs `pnpm test` after `pnpm payload migrate`, so the contract tests also run against Postgres 18. Without `DATABASE_URL` (a plain local `pnpm test`), the Postgres half is skipped.
- **Consequences:** `party-rooms` is still registered but nothing reads or writes it; P2.11 removes it. Rooms open at deploy time are lost in the move (they last 30 minutes at most).
- **Revisit when:** P2.11 removes `party-rooms`, P2.13 versions the room state, or P2.23 builds the `/studio` numbers.
- **Links:** P2.10, D-009, D-018, D-045, `src/lib/roomStore.ts`, `src/migrations/20261205_075139_live_rooms.ts`

## D-047 — Folder boundaries: details beyond the plan

- **Status:** Proposed
- **Date:** 2026-12-05
- **Decided by:** agent design in P2.12; not yet reviewed by the user.
- **Context:** P2.12 splits `src` into `shared`, `server` and `client` so the mobile build can bundle the player screens (D-013). The plan lists the main moves; a few files and the exact boundary rule were left open.
- **Decision:**
  - `actionRules.ts` and `gameLimits.ts` (with its test) move to `src/shared/game/`: the engine and the player screens both import them, and client code may not reach `src/lib` or `src/server`.
  - `OlodoExperience.tsx` moves to `src/client/` with the other screens. It imports only client files, and P2.17 deletes it when the real routes land. `src/components/` and `src/types/` are gone.
  - `stemDictionary.ts` stays in `src/lib/`: only server code and Ops Studio use it.
  - Inside `src/client/`, siblings import each other by relative path (`./arcadeAudio`).
  - `src/boundaries.test.ts` uses an allowlist, not only the plan's deny list. Client code may import `src/client`, `src/shared` and packages other than `next`, `payload`, `@payloadcms/*`, `@payload-config`, `server-only`, `pg` and `node:*`. Shared code may import only `src/shared` and the same packages, so nothing reaches the server through `shared`. Relative imports are resolved and must stay inside the allowed folders. Test files are skipped: they are never bundled, and `gameLimits.test.ts` drives the engine.
  - `tsconfig.json` is unchanged: the existing `@/*` alias covers the new folders.
- **Consequences:** a new client import of `src/lib` or `src/server` fails `pnpm test`. P2.13 adds its engine rule to the same test file.
- **Revisit when:** P2.13 extends the boundary test, P2.16 adds the platform layer, or the mobile build (phase 4) gets its own tsconfig.
- **Links:** P2.12, D-013, ARCHITECTURE "Web frontend", `src/boundaries.test.ts`

## D-048 — Player-facing screens before the server refactors

- **Status:** Accepted
- **Date:** 2026-12-05
- **Decided by:** the user in chat ("Screens first"), when asked to make the web app user ready.
- **Context:** the plan chains P2.13 (engine refactor), P2.14 (`/api/v1`), P2.15 (304 polling) and P2.16 (`useRoom` hook) before P2.17 (real routes), P2.18 (full-screen layout, PWA) and P2.19 (accessibility). Nothing changes on screen until P2.17.
- **Decision:** do P2.17, P2.18 and P2.19 next, on the current `/api/rooms` routes and polling. P2.13–P2.16 follow.
- **Consequences:** P2.16 replaces the polling inside `PlayerDeviceFrame` and `TvStageView` with its hook later, so some screen code is touched twice. P2.17 already does P2.16's step 3 for real phones (seats in `localStorage`).
- **Revisit when:** P2.16 starts.
- **Links:** P2.13–P2.19, D-049

## D-049 — Real routes: details beyond the plan

- **Status:** Proposed
- **Date:** 2026-12-05
- **Decided by:** agent design in P2.17; not yet reviewed by the user.
- **Context:** P2.17 splits the one tabbed page into real routes. The plan leaves some choices open.
- **Decision:**
  - `/join/:code`, `/room/:code` and `/tv/:code` are rewritten in `next.config.ts` to static pages `/join`, `/room` and `/tv`, so the build's route table lists those three as static (○), not `[code]`. A `[code]` folder would render on the server for every new code. The screens read the code with `roomCodeFromPath` (`src/client/routes.ts`).
  - `PlayerDeviceFrame` takes a `route` (`play`, `join` or `room`) and keeps its own screens. On each screen change it puts the address in step with `history.replaceState`: the party hub is `/join[/<code>]`, a seat in a room is `/room/<code>`, and other screens are `/play`. It replaces the entry rather than adding one, so Back leaves the game instead of stepping through its screens. Home and Play are separate documents, linked by full page loads, because `src/client` may not import `next/link`.
  - A real phone's seat is saved in `localStorage` as `olodo-seat-<CODE>`, so it survives closing the tab (P2.16 step 3, done early). The lab's phones keep per-slot `sessionStorage`. `/join/<code>` with a saved seat for that room goes straight back into it, so rescanning the QR returns a player to their seat. In one browser profile all tabs share the seat.
  - Invite links and QR codes use `window.location.origin`, not `PUBLIC_WEB_ORIGIN`: on the web they are the same, and preview deployments and LAN tests stay self-consistent. The mobile build gets its origin from the platform layer (P2.16). `/?room=ABCD` redirects (307) to `/join/ABCD`, and the query string comes along.
  - The landing screen became `LandingScreen` and `HomeScreen`, so `/` ships no catalog. Real players start with an empty name, while the lab's phones are named. On a real phone, the lobby's TV STAGE button opens `/tv/<code>` in a new tab. The TV page has no demo button.
  - `OlodoExperience.tsx` became `src/app/(frontend)/studio/_components/PartyLab.tsx` at `/studio/lab`, behind the same admin check as `/studio`, with its phones and TV tabs and without the single-phone tab. The studio links point there.
- **Consequences:** a phone and the lab in the same tab no longer share a seat. Old `?lab=1` links show the home page.
- **Revisit when:** P2.16 builds `useRoom` and the platform layer, or the mobile build needs the public origin.
- **Links:** P2.17, D-048, `next.config.ts`, `src/client/routes.ts`

## D-050 — Full-screen layout and install: details beyond the plan

- **Status:** Proposed
- **Date:** 2026-12-05
- **Decided by:** agent design in P2.18; not yet reviewed by the user.
- **Context:** P2.18 removes the phone bezel, splits the CSS and makes the game installable. A few choices were left open.
- **Decision:**
  - App icons are drawn at build time with `ImageResponse` (`src/app/(frontend)/appIcon.tsx`): an amber square with "O!". No PNG is committed, so Git LFS is not needed for them.
    - `icon.tsx` and `apple-icon.tsx` set the favicon and the iPhone icon.
    - Inside a route group Next gives `icon.tsx` a hashed address, so the manifest points at `/install-icon/192` and `/install-icon/512`, a static route handler.
    - `public/favicon.svg` (the old generic icon) is deleted.
  - The manifest's `start_url` is `/play` and it uses `display: standalone`.
  - Layout:
    - On a phone, `.phone-frame` fills the screen: `100dvh`, safe-area padding, and `viewport-fit=cover` in the root layout's `viewport`.
    - Over 480 px it is a centred 480 px column.
    - The lab's phones keep their bezel through `.stage-phone` in `studio/lab/lab.css`, which `studio/lab/page.tsx` imports.
    - `studio/studio.css` holds the former "OPS STUDIO" section and loads through `studio/layout.tsx`.
  - Tokens:
    - `@theme inline` maps the existing colour variables to Tailwind colours (`bg-amber`, `text-ghost` and so on);
    - it adds `font-arcade`, `font-body`, `font-code` and `rounded-chunky`;
    - spacing keeps Tailwind's scale.
    - The screens are not rewritten in utilities yet: the plan says "as you touch it", so each later screen change converts what it touches.
  - Audio: the first `touchend`, `click` or `keydown` anywhere unlocks Web Audio with a silent buffer, and every sound before that is skipped.
  - No offline service worker: the plan makes it optional, and offline play needs the Pass & Play reducer first (P2.20).
- **Consequences:** the game CSS is 2,698 lines, down from 4,367, and `/` ships no studio CSS. Admin pages may still load game CSS (the root layout imports it).
- **Revisit when:** P2.19 (accessibility), P2.20 (offline Pass & Play), or real icon artwork exists (P4.05).
- **Links:** P2.18, D-048, D-049

## D-051 — End-to-end test and room sync: details beyond the plan

- **Status:** Proposed
- **Date:** 2026-12-05
- **Decided by:** agent design in P2.26; not yet reviewed by the user.
- **Context:** P2.26 played every player flow in real browsers, fixed what broke and added a Playwright suite. The plan leaves these choices open.
- **Decision:**
  - Room sync on phones and TVs (`src/client/roomSync.ts`):
    - one poll in flight per screen; a poll that has not answered after 10 s is dropped, so a hung request never stops polling;
    - an older version of the same room never replaces a newer one on screen (`newerRoom`); equal versions replace, so presence and timer updates still show;
    - a poll that answers after the player left is ignored;
    - a TV shares one pending viewer-token request, so one TV never takes both TV slots.
  - Built-in rounds, used while no party pack is published, name what to answer: Bomb Link "NAME A FOOD", Hivemind "NAME A FRUIT", and Fib & Flame as a group roast ("Finish the sentence…"), because it has no true answer. These stand in for content and do not replace the admin's packs.
  - Screens show play controls only to seats the engine lets act (`seatCan`): eliminated players see "YOU'RE OUT THIS MATCH" instead of vote, answer, bluff or jury buttons, and in Fake Olodo only the speaker gets the clue box.
  - The host can return the room to the lobby from the forfeit screen ("Back to lobby (switch game)"); the engine already allowed it.
  - The Classic Prompt deck will not start while the picked categories hold no live cards, and says why.
  - The e2e suite:
    - `@playwright/test` 1.65.2 on the installed Google Chrome (`channel: 'chrome'`), so nothing is downloaded;
    - it runs against a server that is already up (`E2E_BASE_URL`, default http://localhost:3000) and never starts one; one worker;
    - waits are long (90 s per check, 10 min per test), because on this 2-core, low-memory machine the dev server stalls for 10–60 s;
    - the linked flow plays Deck + Jury: whether the jurors' OLODO taps land or the round's timer runs out, the hot seat takes the strike, so the outcome does not depend on beating a timer;
    - host-only controls are looked up on whichever phone holds the host seat, since a stall over 20 s can move it (G-021);
    - the TV waits on `about:blank` during the round, to keep one page fewer polling;
    - each run leaves a few rooms on the dev database; they expire like any room.
- **Consequences:** the suite does not prove the other six linked modes, the eliminated-player screens or the Fake Olodo speaking order; those were checked by hand once (P2.31 adds them). A flow that only fails when a timer is beaten by a few seconds can pass the suite.
- **Revisit when:** P3.08 runs the suite on CI against previews, or the dev machine gets more memory.
- **Links:** P2.26, P2.31, P3.08, G-021, `e2e/`, `playwright.config.ts`, `src/client/roomSync.ts`
