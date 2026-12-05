# Olodo Uprising — Project plan

> Master task list, written 2026-11-27. Status lives in [CHECKLIST.md](CHECKLIST.md), not here.
> Target design: [ARCHITECTURE.md](ARCHITECTURE.md) · Reasons: [DECISIONS.md](DECISIONS.md) · Services and env var names: [ACCOUNTS.md](ACCOUNTS.md) · Process: [AGENT_RULES.md](AGENT_RULES.md) · Repo intro: [README.md](../README.md)

Olodo Uprising is a phone party game, with Pass & Play on one phone and Linked Party across several phones plus a TV view, and an operator studio, all in one Next.js 16 + Payload 4 app that runs on Figma Make today. This plan takes it from the finished phase 0 foundation to a public web launch (phases 1–3), then to Android and iOS apps built from the same code (phase 4), with a realtime scale step once traffic needs it. Every task has a permanent ID, concrete steps and a testable acceptance check, so any agent can pick up the next one from the repo alone.

## How to use this file

1. Read `## Current status` in [CHECKLIST.md](CHECKLIST.md) to find the current phase and which tasks are claimed.
2. Take the **lowest-numbered** task in the current phase that is unchecked and unclaimed, whose **Depends on** tasks are all `[x]`, and that is not **Needs user: yes**. AGENT_RULES.md §2 is the authority on picking and claiming.
3. Do the **Steps**, then prove every **Acceptance** line with real output. A task is done only when all its acceptance lines pass (AGENT_RULES.md §12).
4. **Needs user: yes** tasks wait for the user: an account, an approval, a decision, or access to Figma Make. CHECKLIST.md lists them under "Waiting on the user".
5. If every open task in the current phase is blocked or needs the user, say so in the Session log and ask the user before you start the next phase.
6. Line numbers in **Files/areas** are from commit `86de750` and will drift. Search for the named function or string.
7. Until the hosting move (P2.11), nothing can run end to end outside Figma Make (AGENT_RULES.md §6.6). Phase 1 tasks are therefore written so that local unit tests prove them. The checks that need the Figma preview are collected in P1.21.
8. IDs never change. Add new work at the end of its phase with the next free ID, and list it in CHECKLIST.md under "Not in the plan yet".
9. Run commands as AGENT_RULES.md §6 says. On this machine that is `volta run --node 24.22.3 npx -y pnpm@10.34.3 <script>`.

## Phases at a glance

| Phase | Goal | Tasks | Rough size |
| --- | --- | --- | --- |
| 0 | Foundation: git, CI, engine tests, content backup, hosting decision | P0.01–P0.08 | Code done; ~½ day of user time left |
| 1 | Fix the 12 launch blockers on Figma Make; private 3-phone test | P1.01–P1.21 | ~12–16 developer-days |
| 2 | Move to Vercel + Neon, then build the real web product | P2.01–P2.31 | ~30–40 developer-days |
| 3 | Harden, then launch publicly on the web | P3.01–P3.13 | ~12–18 developer-days, plus legal review |
| 4 | Android and iOS apps, closed testing, store release | P4.01–P4.13 | ~20–30 developer-days, plus store review time |
| Scale | WebSockets when load demands it | S.01–S.05 | ~6–10 developer-days |

---

## Phase 0 — Foundation

**Goal:** a repo that any agent can work in safely, with checks in CI, the content backed up out of Figma, and the hosting decision made.

**Exit gate:**
- `main` is on the private `github.com/Mupesa/Olodo` and the CI workflow is green on it.
- `pnpm typecheck` and `pnpm test` pass locally (13 passing tests, 7 expected failures).
- `seed/*.json` is committed, and its document counts match the Figma admin lists (P0.07).
- D-007 is Accepted or Rejected in DECISIONS.md (P0.08).
- The agent doc set is committed (P0.06).

**Rough size:** the code work is done. About half a day of user time is left (P0.06–P0.08).

### P0.01 — Git repo, LF line endings, private remote
**Why:** every later task needs history, safe line endings for the Linux lifecycle scripts, and an off-machine copy (D-001, D-002).
**Files/areas:** `.gitattributes`, `.figma/make/*`, git config, `origin`
**Steps:** (done 2026-11-26/27)
1. `git init`, with `* text=auto eol=lf` in `.gitattributes`.
2. Set the `.figma/make` scripts to mode `100755`.
3. Baseline commit `716b119`, authored as anesumupesa@gmail.com.
4. Push to `origin` `github.com/Mupesa/Olodo`. The repo was made private on 2026-11-27.
**Acceptance:** `git ls-files -s .figma/make` shows `100755` for `analyze-routes`, `deploy`, `deploy-preview`, `dev`, `format`, `install`, `langserver`. `git log --format=%ae` shows only anesumupesa@gmail.com. `git rev-parse --short origin/main` prints `86de750`.
**Depends on:** none
**Size:** S
**Needs user?** no (done)

### P0.02 — Pin the toolchain
**Why:** one Node and pnpm version everywhere, so CI and agents behave the same (D-003).
**Files/areas:** `.mise.toml`, `.github/workflows/ci.yml`, `package.json` `engines`
**Steps:** (done) Node 24.22.3 and pnpm 10.34.3 are pinned in `.mise.toml`, and CI uses the same versions. This machine's global Node is 22, so local commands go through Volta.
**Acceptance:** `.mise.toml` and `ci.yml` name the same versions. `volta list node` shows `node@24.22.3`.
**Depends on:** none
**Size:** S
**Needs user?** no (done)

### P0.03 — Engine tests, including known-bug tests
**Why:** the room engine holds every game rule; phase 1 changes it heavily and needs a safety net (D-005).
**Files/areas:** `src/lib/roomEngine.test.ts`, `vitest.config.ts`
**Steps:** (done in `86de750`)
1. Vitest tests for a full round of every mode, elimination and victory, secret-word redaction, and a persistence round-trip.
2. Seven `it.fails` tests that reproduce known launch blockers. Each is flipped to `it` by the phase 1 task that fixes it.
**Acceptance:** `pnpm test` prints `Tests  13 passed | 7 expected fail (20)` (checked 2026-11-27).
**Depends on:** none
**Size:** M
**Needs user?** no (done)

### P0.04 — Typecheck in the build and CI
**Why:** type errors were hidden by `ignoreBuildErrors`; CI must catch regressions on every push (D-004).
**Files/areas:** `package.json` scripts, `next.config.ts`, `.github/workflows/ci.yml`
**Steps:** (done in `86de750`)
1. Add `pnpm typecheck` (`next typegen && tsc --noEmit`) and `pnpm test` (`vitest run`).
2. Remove `ignoreBuildErrors`.
3. GitHub Actions runs a frozen-lockfile install, then typecheck, then tests. There is no build step: `buildFigmaConfig()` needs Figma platform env vars. That shortcut is commented in `ci.yml`, and P2.08 removes it.
**Acceptance:** `grep -n ignoreBuildErrors next.config.ts` finds nothing. The first CI run (45888054445) passed.
**Depends on:** P0.01
**Size:** S
**Needs user?** no (done)

### P0.05 — Roadmap and architecture docs
**Why:** agents need one agreed target design and build order.
**Files/areas:** `docs/ARCHITECTURE.md`; roadmap mirror in Claude Docs (read-only, see AGENT_RULES.md §4.2)
**Steps:** (done 2026-11-26/27) Three design reviews (game server, platform, frontend/mobile) went into the production roadmap and `docs/ARCHITECTURE.md`.
**Acceptance:** `docs/ARCHITECTURE.md` exists and covers the stack, game server, CMS, hosting, frontend, mobile and build order. It is not committed yet; it goes in with P0.06.
**Depends on:** none
**Size:** M
**Needs user?** no (done)

### P0.06 — Agent doc set
**Why:** Claude Code, Antigravity and other agents must be able to resume from the repo with no chat history.
**Files/areas:** `docs/PLAN.md`, `docs/CHECKLIST.md`, `docs/DECISIONS.md`, `docs/ACCOUNTS.md`, `docs/AGENT_RULES.md`, `README.md`, `AGENTS.md` "Start here" block, `.agents/rules/agent-rules.md`, `docs/ARCHITECTURE.md`
**Steps:**
1. Write the files (three agents, 2026-11-27).
2. The user reviews them.
3. Commit them as `docs: add agent doc set`, staging files by name.
4. Push only with the user's OK (AGENT_RULES.md §5.4).
5. On the first Antigravity session, run the include check in AGENT_RULES.md §0.1.
**Acceptance:** `git ls-files docs README.md` lists all six docs and the README. Every relative link in them points to a file that exists. CI is green on the pushed commit.
**Depends on:** P0.05
**Size:** S
**Needs user?** yes (review, and OK to push)

### P0.07 — Export content out of Figma's database
**Why:** Figma's beta database holds the only copy of every prompt, stem, party pack and setting, with no backup. Phase 2 seeds the new database from this export.
**Files/areas:** new `seed/prompts.json`, `seed/stems.json`, `seed/party-packs.json`, `seed/game-mechanics.json`, `seed/tags.json`, `seed/folders.json`, `seed/media.json` plus `seed/media/<files>`, `seed/archive/audit-logs-<date>.json`
**Steps:** the account owner does this from inside Figma Make, or from a browser signed in to the published site's `/admin`.
1. **Preferred:** open the Figma Make file and ask its agent to read every document with its Payload data tooling (the `payload-content` skill) and write the files above:
   - `prompts`, `stems`, `party-packs`, `tags`, `folders` and `media`, all documents at `depth: 0`;
   - the `game-mechanics` global;
   - all `audit-logs`, into `seed/archive/`.
   It must skip `party-rooms` and `admins`. Each collection file keeps Payload's list shape: `{ "docs": [...], "totalDocs": n }`.
2. **Fallback, done by the user personally:** in a browser signed in at `<published site>/admin`, open these URLs and save each response with the file name above:
   - `/api/prompts?depth=0&limit=1000&sort=code`
   - `/api/stems?depth=0&limit=1000`
   - `/api/party-packs?depth=0&limit=1000&sort=code`
   - `/api/globals/game-mechanics?depth=0`
   - `/api/tags?depth=0&limit=1000`
   - `/api/folders?depth=0&limit=1000`
   - `/api/media?depth=0&limit=1000`
   - `/api/audit-logs?depth=0&limit=5000&sort=-createdAt`

   Download every file listed under `url` in the media response into `seed/media/`. Images go through Git LFS by `.gitattributes`.
3. In every collection file, check that `totalDocs` equals the length of `docs`. If it does not, raise `limit` and save again.
4. Copy the files into this repo's git-ignored `seed/` folder and keep a backup copy outside the repo. The repo is public (D-044), so do not commit them until P0.09 decides where secret answers live.
5. Write the counts for each file in the CHECKLIST Session log.
**Acceptance:**
- `seed/` holds the files above.
- Each `totalDocs` equals `docs.length`, and each count equals the matching list count in the Figma `/admin`.
- `seed/party-packs.json` contains `secretWord` values.
- A second export later (P2.11 step 2) diffs cleanly except for intentional edits.
**Depends on:** none (do this first; it is the most urgent open item)
**Size:** S
**Needs user?** yes (Figma Make access as the account owner)

### P0.08 — Decide the hosting move (D-007)
**Why:** phase 2 starts by leaving Figma Make for Vercel + Neon + Vercel Blob. ARCHITECTURE.md "Hosting" recommends it, but the user has not decided.
**Files/areas:** `docs/DECISIONS.md` (D-007), `docs/ARCHITECTURE.md` "Hosting, environments and operations"
**Steps:**
1. The user reads D-007 and the "Why move earlier" paragraph, which estimates 3–5 developer-days and about $40–120 a month.
2. Record Accepted or Rejected in DECISIONS.md and in the CHECKLIST Session log.
3. If Rejected, mark P2.01–P2.11 BLOCKED in CHECKLIST.md, and add replacement "stay on Figma" tasks at the end of phase 2. ARCHITECTURE "While still on Figma Make" describes that path.
**Acceptance:** D-007 shows status Accepted or Rejected, dated.
**Depends on:** none
**Size:** S
**Needs user?** yes (decision)

### P0.09 — Decide where secret answers live now that the repo is public
**Why:** the repo became public on 2026-12-05 (D-044). The content export (P0.07) holds party-pack secret words and truth answers, and the seed script (P2.06) needs them, but they must not be committed.
**Files/areas:** `docs/DECISIONS.md` (D-024, D-044), `.gitignore` (`/seed/`), P0.07, P2.06
**Steps:**
1. The user picks one: a separate private repo for `seed/` (for example `justjokinglabs-stack/olodoo-content`); seed files kept only outside git, with an encrypted backup; or commit everything except the secret fields and load those from a private store.
2. Record the choice in DECISIONS.md, then update P0.07 step 4 and P2.06.
**Acceptance:** a dated decision names where the secret answers live and how P2.06 reads them. Nothing secret is in the public repo's history.
**Depends on:** none
**Size:** S
**Needs user?** yes (decision)

---

## Phase 1 — Fix the launch blockers (on Figma Make)

**Goal:** the current Figma-hosted app becomes safe to play with friends. Secret answers stay on the server; seats, strikes and votes follow the rules; concurrent writes are no longer lost; the studio sits behind login. Small and fast, shipped before the hosting move.

**Exit gate:**
- `grep -c "it.fails(" src/lib/roomEngine.test.ts` prints `0`, and `pnpm test` passes with a new test for every blocker.
- `pnpm typecheck` passes, and CI is green on `main`.
- P1.13 passes: parallel joins lose no writes on the Figma preview.
- P1.21's smoke list passes on the published Figma site. It covers:
  - no secret words in the page source or the public APIs;
  - `GET /api/rooms` returns 405;
  - `/studio` requires login;
  - no seat token in any URL;
  - a 3-phone + TV game of all 7 modes;
  - the host stays host while idle.

**Rough size:** ~12–16 developer-days, plus user time for P1.13 and P1.19–P1.21.

**Ground rules for this phase:**
- Figma Make rules in `AGENTS.md` still apply. In particular, keep `buildFigmaConfig()` and don't edit `src/app/(payload)/`.
- Avoid Payload schema changes. Store new room-level state inside the `modeState` JSON wrapper, next to `__forfeit` and `__ghostFeed` (see `serializeRoomForDb`, `roomEngine.ts:1689`).

**Blocker → task map** (from the code review):

| # | Blocker | Task |
| --- | --- | --- |
| 1 | Secret words, true answers and audit logs reach the browser | P1.01 |
| 2 | Host role moves after ~18 s because polls never save `lastSeenAt` | P1.02 |
| 3 | Fib & Flame option IDs leak the truth and the author | P1.03 |
| 4 | Strike-threshold limits disagree (99 / 10 / 5) | P1.04, P1.20 |
| 5 | Ops Studio is public; server actions fake success | P1.05 |
| 6 | Repeated confirms and late jury votes add strikes | P1.06 |
| 7 | Concurrent writes, joins included, are lost | P1.07, P1.13 |
| 8 | Public room list; the TV attaches to strangers' rooms | P1.08 |
| 9 | Eliminated players' input counts | P1.09 |
| 10 | Anyone can open voting or resolve forfeits; the hot seat votes on itself | P1.10 |
| 11 | Every room gets the same round-1 content | P1.11 |
| 12 | Player secret sent in the query string | P1.12 |

**Known-bug test → task map** (`src/lib/roomEngine.test.ts`, `describe('known bugs (fix in phase 1)')`):

| Test | Task |
| --- | --- |
| `blocker 3: Fib & Flame option ids do not reveal the truth or the author` | P1.03 |
| `blocker 6: confirming a reveal twice adds only one strike` | P1.06 |
| `blocker 6: a late jury vote after the verdict adds no extra strike` | P1.06 |
| `blocker 9: an eliminated player cannot submit a Hivemind answer` | P1.09 |
| `blocker 10: a non-host cannot rewind a last stand by opening voting` | P1.10 |
| `blocker 10: the hot-seat player cannot pass their own jury vote` | P1.10 |
| `crossfire: a player cannot tap a tile that is not on their console` | P1.10 |

### P1.01 — Blocker 1: secret answers and audit logs stay on the server
**Why:** the home page ships every `secretWord` and `truthAnswer`, plus recent audit logs, to every visitor. The raw `/api/party-packs`, `/api/audit-logs` and GraphQL routes are publicly readable too (D-016).
**Files/areas:**
- `src/lib/catalog.ts` (`fetchCatalogUncached` 40-203, secrets 134-135, audit 70-76)
- `src/app/(frontend)/page.tsx:5`
- `src/types/olodo.ts` (`GameCatalog`)
- `src/collections/PartyPacks.ts:12`, `src/collections/AuditLogs.ts:8`
- `src/app/api/rooms/**`
- `src/components/OlodoExperience.tsx`, `PlayerDeviceFrame.tsx`, `TvStageView.tsx`
**Steps:**
1. Create `src/lib/serverCatalog.ts`, starting with `import 'server-only'` (if the import does not resolve, add the `server-only` package). Move the full loader there as `getServerCatalog()`.
   - Read party packs with `overrideAccess: true`: this is trusted server code, and step 5 closes public read.
   - Keep the `unstable_cache` tags from `getCachedGameCatalog`.
   - Add `getRecentAuditLogs()` for `/studio` only.
2. In `src/lib/catalog.ts`, add a pure `toPublicCatalog(full)` and `getPublicCatalog()`. They return `{ prompts, stems, mechanics, generatedAt }`, with active prompts and stems only, typed as a new `PublicCatalog` in `src/types/olodo.ts`.
3. `page.tsx` passes `getPublicCatalog()`. Change the client components' props to `PublicCatalog`, and let `pnpm typecheck` find every client use of `partyPacks` or `auditLogs`.
4. The room routes (`src/app/api/rooms/route.ts`, `[code]/route.ts`, `[code]/action/route.ts`, `[code]/stage/route.ts`) use `getServerCatalog()`.
5. Set `read` to `isPayloadAdmin` in `PartyPacks.ts` and `AuditLogs.ts`. Prompts, stems, mechanics and media stay public.
6. Add `src/lib/catalog.test.ts`: the JSON of `toPublicCatalog(fixture)` has no `secretWord`, `truthAnswer`, `partyPacks`, `auditLogs` or `decoyOptions` keys.
**Acceptance:**
- `pnpm test` passes, including the new catalog test, and `pnpm typecheck` passes.
- `grep -rn "secretWord\|truthAnswer" src/components` matches only `OpsStudio.tsx`, which gets server data through `/studio` after P1.05.
- `grep -n "getCachedGameCatalog" "src/app/(frontend)/page.tsx"` finds nothing.
- Checked in P1.21: the page source of `/` contains none of the secret words in `seed/party-packs.json`, and anonymous `/api/party-packs` and `/api/audit-logs` return 403.
**Depends on:** P1.05 (the studio must load its own server data first)
**Size:** M
**Needs user?** no

### P1.02 — Blocker 2: save the heartbeat so the host stays host
**Why:** `GET /api/rooms/[code]` sets `lastSeenAt` in memory but saves it only when a timeout fires. After 18 s an active host looks stale and loses the host role.
**Files/areas:** `src/app/api/rooms/[code]/route.ts:45-58`, `src/lib/roomEngine.ts:891-906` (failover in `evaluateRoomTimeouts`), `src/lib/roomService.ts` (from P1.07)
**Steps:**
1. In the state read (`getRoomState` in `roomService.ts`), when `now - seat.lastSeenAt >= 5000`, set `lastSeenAt` and save through `mutateRoom` **without bumping `version`**.
   - A presence-only write that hits a version conflict is dropped, not retried.
   - A game write may overwrite one heartbeat. That is acceptable, because heartbeats repeat every 5 s and failover waits 20 s.
2. Stage (TV) reads never count as presence.
3. Failover (ARCHITECTURE "Timers and lifecycle"):
   - promote only after 20 s without a host heartbeat (today 18 s);
   - promote the human seat seen **most recently**, within 10 s (today: the first seat in the array, within 12 s);
   - the promotion bumps `version`.
4. Add tests with an injected clock:
   - the host polls every 3 s for 120 s and stays host;
   - the host goes silent and, 21 s later, a poll by p2 promotes p2;
   - with two candidates, the more recently seen one wins;
   - a presence write leaves `version` unchanged.
**Acceptance:** the new tests pass. Checked in P1.21: a host phone left idle in the lobby for 2 minutes keeps the host crown.
**Depends on:** P1.07
**Size:** S
**Needs user?** no

### P1.03 — Blocker 3: random Fib & Flame option IDs
**Why:** the option IDs `opt_truth` and `opt_<playerId>` tell every phone which card is true and who wrote each bluff. The fallback bluff text also names its author (D-016).
**Files/areas:** `src/lib/roomEngine.ts` `buildFibVoteCards` (558-586: IDs at 567 and 576, fallback text at 565), `VOTE_BLUFF` (1339), `finalizeFibReveal` (588)
**Steps:**
1. Give each card a random opaque ID, such as `opt_` plus 8 random bytes in hex from the engine's existing `crypto`. Keep `authorId` and `isTruth` server-side, as today.
2. Replace the fallback text `"… (<name>'s panic)"` with text that does not name the player.
3. Keep `shuffle(cards)`.
4. Make sure `VOTE_BLUFF` and the reveal look cards up by ID only.
**Acceptance:** in `src/lib/roomEngine.test.ts`, flip `it.fails` → `it` for `blocker 3: Fib & Flame option ids do not reveal the truth or the author`, and it passes. A new test checks that no projected option's `text` contains a player's name when that player skipped the bluff.
**Depends on:** none
**Size:** S
**Needs user?** no

### P1.04 — Blocker 4: one strike-threshold limit in code
**Why:** the studio accepts 99, `party-rooms.strikeThreshold` allows at most 10, and `CONFIGURE_ROOM` clamps to 5. A default above 10 makes room creation fail with a 500.
**Files/areas:**
- `src/app/api/rooms/route.ts:84` (new room takes `defaultStrikeThreshold` unclamped)
- `src/lib/roomEngine.ts:1041` (`CONFIGURE_ROOM`)
- `src/app/(frontend)/actions.ts:351` (`saveMechanicsOpsAction`, clamp 99)
- `src/components/OpsStudio.tsx` (mechanics form)
- `src/components/PlayerDeviceFrame.tsx:174,674` (Pass & Play threshold)
**Steps:**
1. Add `src/lib/gameLimits.ts` with `STRIKE_THRESHOLD = { min: 1, max: N }` and `clampStrikeThreshold(n)`.
   - Use the maximum agreed in DECISIONS.md (G-series).
   - If none is recorded, use 5: that is what `CONFIGURE_ROOM` enforces today, so behaviour does not change.
2. Use `clampStrikeThreshold` at room creation, in `CONFIGURE_ROOM`, in `saveMechanicsOpsAction`, in Pass & Play setup, and as the studio input's `max`.
3. Add tests:
   - a catalog with `defaultStrikeThreshold: 99` creates a room with threshold `N`;
   - `CONFIGURE_ROOM` with 0 gives 1, and with 50 gives `N`.
**Acceptance:** the tests pass. `grep -rn "Math.min(99\|Math.min(5, Math.max(1" src` finds nothing. The schema limits are aligned separately, in P1.20.
**Depends on:** none
**Size:** S
**Needs user?** no

### P1.05 — Blocker 5: Ops Studio behind login at `/studio`
**Why:** anyone can open the Ops Studio from a home-page button, and its server actions return fake "Staged" success to anonymous callers (D-014).
**Files/areas:**
- `src/components/OlodoExperience.tsx` (`experience === 'admin'` branch 125-135; button 162-164)
- `src/components/OpsStudio.tsx`
- `src/app/(frontend)/actions.ts` (every `if (!user)` branch: ~79, 171, 230, 298, 363)
- new `src/app/(frontend)/studio/page.tsx`
- new `src/lib/studioData.ts`
- `src/lib/catalog.ts:219` (`listRecentActiveRooms`)
**Steps:**
1. Create `src/app/(frontend)/studio/page.tsx`, a server component.
   - Get the user: `const { user } = await payload.auth({ headers: await headers() })`.
   - If there is no user, or `user.collection !== 'admins'`, call `redirect('/admin/login?redirect=%2Fstudio')`.
   - Otherwise render `<OpsStudio>` with the full catalog, live rooms and audit logs loaded on the server.
2. Move `listRecentActiveRooms` into `src/lib/studioData.ts` (with `import 'server-only'`).
   - Until P1.01 adds `getServerCatalog()`, load the full catalog here with the existing `getCachedGameCatalog()`.
   - P1.01 then switches it.
3. Remove the `OPS STUDIO ↗` button and the `admin` experience from `OlodoExperience.tsx`. In `OpsStudio`, `onExit` links to `/`.
4. In `actions.ts`, start every exported action with a shared `requireAdmin()`. It returns `{ ok: false, persistedToDb: false, message: 'Sign in at /admin first.' }` when there is no admin user. Delete every "Staged …" success path.
5. OpsStudio shows that failure message instead of "staged" wording.
6. `/studio` will show as `ƒ (Dynamic)` in `figma make verify-deploy`, because it reads the session. That is expected and allowed: it is not a public content route. `/` must stay static.
**Acceptance:**
- `pnpm typecheck` passes.
- `grep -n "Staged" "src/app/(frontend)/actions.ts" src/components/OpsStudio.tsx` and `grep -n "OPS STUDIO" src/components/OlodoExperience.tsx` find nothing.
- Checked in P1.21: anonymous `/studio` redirects to `/admin/login`, and a signed-in admin sees the studio.
**Depends on:** none
**Size:** M
**Needs user?** no

### P1.06 — Blocker 6: strikes apply once per outcome
**Why:** repeated CONFIRM taps during a forfeit add strikes, and jury votes that arrive after the verdict re-apply the strike.
**Files/areas:** `src/lib/roomEngine.ts`: `triggerStrikeForfeit` (454), `JURY_VERDICT` (1402), `CONFIRM_ROUND_OUTCOME` (1441), `TAP_CROSSFIRE_TILE` misfire (1357), `FLING_BOMB` (1251)
**Steps:**
1. `triggerStrikeForfeit` does nothing unless `room.status === 'playing'`.
2. `CONFIRM_ROUND_OUTCOME`:
   - host only;
   - requires `room.status === 'playing'` and a `reveal` or `cleared` phase;
   - otherwise rejected with code `PHASE_MISMATCH`.
3. `JURY_VERDICT` is rejected unless `room.status === 'playing'`.
4. Add tests for other double-trigger paths: a second misfire tap, and a bomb fling after the explosion.
**Acceptance:** flip `it.fails` → `it` for `blocker 6: confirming a reveal twice adds only one strike` and `blocker 6: a late jury vote after the verdict adds no extra strike`, and both pass. A new test: a second Crossfire misfire during the forfeit leaves strikes at 1.
**Depends on:** none
**Size:** S
**Needs user?** no

### P1.07 — Blocker 7: compare-and-set room writes
**Why:** every route reads, modifies and writes the room with no version check, so two phones acting at once lose one write. Joins are lost the same way (D-009).
**Files/areas:**
- `src/app/api/rooms/route.ts:183-203` (join), `src/app/api/rooms/[code]/action/route.ts:53-85`, `src/app/api/rooms/[code]/route.ts`, `src/app/api/rooms/[code]/stage/route.ts`
- new `src/lib/roomStore.ts`, `src/lib/roomService.ts`, `src/lib/roomService.test.ts`
**Steps:**
1. In `src/lib/roomStore.ts`, define `interface RoomRepo { findByCode(code); create(room); updateIfVersion(id, expectedVersion, room): Promise<boolean>; delete(id) }`, with two implementations:
   - `payloadRoomRepo(payload)`: `updateIfVersion` calls `payload.db.updateOne({ collection: 'party-rooms', where: { and: [{ id: { equals: id } }, { version: { equals: expectedVersion } }] }, data: serializeRoomForDb(room) })` and treats `null` as a conflict (see ARCHITECTURE "Where rooms live"). This skips Payload hooks and validation; `party-rooms` has no hooks.
   - `memoryRoomRepo()` for tests, with an atomic compare.
2. Add `mutateRoom(repo, code, fn, { retries: 3 })`. It loads, hydrates and runs `fn`; it writes only when `fn` reports a change (for example by returning `{ changed: true }`), so presence-only writes that keep `version` can still be written; on a conflict it reloads and re-runs `fn`, up to 3 times. After that it throws `RoomBusyError`, which the routes return as HTTP 503 `{ error: { code: 'BUSY', message, retryable: true } }`.
3. Move the logic out of the four route files into `src/lib/roomService.ts`: `hostRoom`, `joinRoom`, `getRoomState`, `applyAction`, `getStage`.
   - Each takes `(repo, catalog, now, input)`, so it can be tested without Payload.
   - The route files become thin: parse the request, call the service, build the response.
4. Make room-code creation collision-safe: create, and on a unique-code clash generate a new code, instead of the find-then-create loop at `rooms/route.ts:61-72`.
5. Add tests in `roomService.test.ts`:
   - two joins interleaved on the memory repo (both load v1, one wins, the other retries) end with both players seated;
   - an action racing a join keeps both;
   - four straight conflicts give `RoomBusyError`.
**Acceptance:** the new tests pass. `grep -n "payload.update(" src/app/api/rooms -r` finds nothing. P1.13 proves the behaviour on Figma's database.
**Depends on:** none
**Size:** M
**Needs user?** no

### P1.08 — Blocker 8: no public room list; TV viewer tokens; lobby-only joins
**Why:** `GET /api/rooms` lists the 12 newest room codes, and the TV auto-attaches to the newest room, which is often a stranger's. The stage route has no auth at all (D-011).
**Files/areas:**
- `src/app/api/rooms/route.ts:25-28` (GET) and the join branch
- `src/components/TvStageView.tsx:40-60` (auto-attach 49-51)
- `src/app/api/rooms/[code]/stage/route.ts`
- new `src/app/api/rooms/[code]/viewers/route.ts`
- `src/components/LinkedPartyViews.tsx` (lobby)
- `src/components/OlodoExperience.tsx` (multi-phone lab → TV)
- `src/lib/roomEngine.ts`, `src/lib/roomService.ts`
**Steps:**
1. Delete the `GET` export from `src/app/api/rooms/route.ts`. The studio's room list comes from `src/lib/studioData.ts` (P1.05).
2. In `TvStageView.tsx`, remove the `/api/rooms` polling and the "recent rooms" list. The TV asks for a room code.
3. Add `POST /api/rooms/[code]/viewers`.
   - The room must exist, must not be expired, and must have fewer than 2 viewers.
   - It returns `{ viewerToken }`, minted with the seat-token helper from P1.12, and stores only the hash in room state (`viewers: [{ id, tokenHash, addedAt }]` inside the `modeState` wrapper).
   - The TV keeps the token in `localStorage`, keyed by room code.
4. The stage route requires `Authorization: Bearer <viewerToken>` and otherwise returns 401 `TOKEN_INVALID`.
5. The host's lobby lists the TV screens (n/2), each with a Remove button. Add a host-only `REMOVE_VIEWER` action.
6. Joins with `intent: 'join'` return 409 `ROOM_LOCKED` when `status !== 'lobby'`, or when the host has locked the room.
   - Locking is a new host lobby action, `TOGGLE_ROOM_LOCK`, stored as `locked` in the wrapper.
   - A reconnect with a valid seat token is always allowed.
7. The multi-phone lab gets its TV a viewer token the same way.
**Acceptance:** new service tests pass for:
- a stage read without a token → 401;
- a third viewer → 409;
- a join while `playing` → 409 `ROOM_LOCKED`, while a reconnect with a valid token → 200;
- `REMOVE_VIEWER` by a non-host → rejected;
- a locked lobby refuses a new join.

`src/app/api/rooms/route.ts` exports no `GET`. Checked in P1.21: `GET /api/rooms` → 405, and a freshly opened TV shows only a code box.
**Depends on:** P1.05, P1.07, P1.12
**Size:** M
**Needs user?** no

### P1.09 — Blocker 9: eliminated players cannot act
**Why:** eliminated players can still submit answers, clues, bluffs and votes, and their input counts toward "everyone has answered".
**Files/areas:** `src/lib/roomEngine.ts` `applyRoomAction` (1003) and the mode cases (1189-1440)
**Steps:**
1. Add an `ACTION_RULES` table and a `checkActionAllowed(room, actor, action)` guard that runs before the `switch` in `applyRoomAction`.
   - In this task, the table holds only the "alive" rule: during `status` `playing` or `forfeit`, eliminated seats are rejected with code `ELIMINATED` for gameplay actions: `SUBMIT_CLUE`, `CAST_VOTE`, `GUESS_SECRET`, `FLING_BOMB`, `CALL_CAP`, `SUBMIT_HIVEMIND`, `SUBMIT_BLUFF`, `VOTE_BLUFF`, `TAP_CROSSFIRE_TILE`, `CLAIM_SPOKEN` and `JURY_VERDICT`.
   - Host room management (`CONFIRM_ROUND_OUTCOME`, `SKIP_AFK_PHASE`, `RETURN_TO_LOBBY`, `REMOVE_PLAYER`), forfeit resolution (`REROLL_FORFEIT`, `RESOLVE_FORFEIT`) and `GHOST_HECKLE` stay open to eliminated seats. Otherwise a room whose host or last failing seat is eliminated would get stuck.
   - This refines ARCHITECTURE's "eliminated players are rejected except for heckles". Note it in DECISIONS.md and ARCHITECTURE.md.
   - P1.10 adds the role and phase rules to the same table.
2. Every "everyone has answered" count (submissions, bluffs, votes, clues) counts alive seats only.
3. Engine errors return a stable code as well as the message: `{ error, code }`. The action route still answers 422.
**Acceptance:** flip `it.fails` → `it` for `blocker 9: an eliminated player cannot submit a Hivemind answer`, and it passes. New tests: an eliminated seat's `CAST_VOTE`, `SUBMIT_BLUFF` and `JURY_VERDICT` are rejected with `ELIMINATED`, and its `GHOST_HECKLE` succeeds.
**Depends on:** none
**Size:** S
**Needs user?** no

### P1.10 — Blocker 10: who may act, and when
**Why:**
- any player can `OPEN_VOTING` in any phase, or `RESOLVE_FORFEIT`;
- the hot-seat player can vote on their own claim;
- anyone can send `CLAIM_SPOKEN`;
- Crossfire taps are not checked against the tapper's own console.
**Files/areas:** `src/lib/roomEngine.ts` (`ACTION_RULES` from P1.09, and the cases at 1160, 1173, 1189, 1208, 1216, 1284, 1357, 1394, 1402)
**Steps:**
1. Fill `ACTION_RULES` from the ARCHITECTURE "API v1" table:

   | Action | Who | When |
   | --- | --- | --- |
   | `CONFIGURE_ROOM`, `ADD_DEMO_BOT`, `TOGGLE_ROOM_LOCK`, `REMOVE_VIEWER` | host | lobby |
   | `START_MATCH` | host | lobby, or `victory` (the rematch button, `LinkedPartyViews.tsx:549`) |
   | `TOGGLE_READY` | any seat | lobby |
   | `REMOVE_PLAYER` | host | any time |
   | `SKIP_AFK_PHASE` | host | playing |
   | `RETURN_TO_LOBBY` | host | `playing`, `forfeit` or `victory` (the victory screen uses it, `LinkedPartyViews.tsx:555`) |
   | `CONFIRM_ROUND_OUTCOME` | host | as P1.06 |
   | `REROLL_FORFEIT`, `RESOLVE_FORFEIT` | host or a failing seat | `forfeit` |
   | `SUBMIT_CLUE` | current speaker | `clue_circle` |
   | `OPEN_VOTING` | host | `clue_circle` |
   | `CAST_VOTE` | alive; target alive and not self | `voting` |
   | `CALL_CAP` | alive, not the previous holder | after a pass |
   | `TAP_CROSSFIRE_TILE` | alive; tile in `tilesByPlayer[actor]` | `active` |
   | `CLAIM_SPOKEN` | active player only | jury |
   | `JURY_VERDICT` | alive, not the active player | jury, `playing` |

2. A wrong phase returns `PHASE_MISMATCH`, replacing today's silent `return {}`. A wrong seat returns `NOT_ALLOWED` or `NOT_YOUR_TURN`. A bad target returns `INVALID_TARGET`.
3. A Crossfire tap on a tile that is not on the tapper's console is rejected with `INVALID_TARGET` and no strike. A misfire on their own console still strikes.
4. Bots act through `stepAiBots`, not `applyRoomAction`, so these rules do not affect them.
5. Check that the player UI shows the new errors as a message and does not break. Look for the 422 handling around the action `fetch` in `PlayerDeviceFrame.tsx`.
6. Two existing tests send actions the new rules forbid, so fix them and explain why in the commit (AGENT_RULES.md §7.3):
   - `a misfired tile strikes the tapper` taps `'NOT A TILE'`, which is on nobody's console. Make it tap a label on p2's own console that matches no active directive (the queued pair's label in the fixture).
   - `reaching the strike limit eliminates; last player standing wins` sends `RESOLVE_FORFEIT` from the juror, who may be neither host nor a failing seat. Send it from the host, `p1`.
**Acceptance:**
- Flip `it.fails` → `it` for `blocker 10: a non-host cannot rewind a last stand by opening voting`, `blocker 10: the hot-seat player cannot pass their own jury vote` and `crossfire: a player cannot tap a tile that is not on their console`. All three pass.
- There is at least one new rejection test per table row.
- `grep -n ") return {}" src/lib/roomEngine.ts` finds nothing: no silent guard is left.
**Depends on:** P1.09
**Size:** M
**Needs user?** no

### P1.11 — Blocker 11: a shuffled content deck per room
**Why:** content is picked with `(round - 1) % length`, so every room in the world plays the same pack, stem and prompt in round 1. Fake Olodo's secret word is predictable as a result.
**Files/areas:** `src/lib/roomEngine.ts` `dealModeRound` (212, with pack index at 224, 269, 297, 317, 339; stems 414; prompts 436), `START_MATCH` (1131), `shuffle` (184)
**Steps:**
1. At `START_MATCH`, build a deck in room state: a shuffled list of the active content IDs for the room's mode (packs, stems or prompts), plus a cursor. Store it as `__deck` in the `modeState` wrapper.
2. `dealModeRound` draws the next ID from the deck. When the deck runs out, it reshuffles, without dealing the last item twice in a row.
3. Randomise the first hot-seat player in the jury modes too, which today is always `alive[0]`.
4. Content that is deactivated mid-game is skipped.
5. (The full content snapshot comes with the engine refactor in P2.13.)
**Acceptance:** new tests pass:
- with 5 Fake Olodo packs, 50 started rooms give at least 3 different round-1 secret words;
- one room draws all 5 packs once before any repeat;
- a deck whose pack has been removed from the catalog still deals.
**Depends on:** none
**Size:** S
**Needs user?** no

### P1.12 — Blocker 12: seat tokens in the Authorization header, hashed
**Why:** the player secret travels in the GET query string, so it lands in logs and browser history. It is also only 96 bits, stored in plain text and compared with `===` (D-011).
**Files/areas:**
- `src/lib/roomEngine.ts:45-51` (`createPlayerId`, `createPlayerSecret`), 1057 (bot secret), 1653-1707 (hydrate/serialize)
- `src/app/api/rooms/[code]/route.ts:18-19`, `src/app/api/rooms/[code]/action/route.ts:28-29`, `src/app/api/rooms/route.ts:149-166` (reconnect)
- `src/components/PlayerDeviceFrame.tsx` (every room `fetch`), `src/components/OlodoExperience.tsx:104`
- `src/lib/roomService.ts`
**Steps:**
1. Add token helpers:
   - `createSeatToken()`: 32 random bytes, base64url;
   - `hashToken(t)`: SHA-256 hex;
   - `tokenMatches(hash, t)` using `crypto.timingSafeEqual`.
2. Store only hashes, in the existing `playerSecrets` field. In TypeScript, rename it `seatTokenHashes`; the DB field name stays, so there is no schema change. Bots get no token.
3. The server reads `Authorization: Bearer <token>` and finds the seat by comparing against every seat's hash. Remove the `playerId` and `secret` query parameters and the `playerId` and `playerSecret` body fields.
4. Host and join return `{ session: { roomCode, playerId, playerName, seatToken } }`. The token is sent only that once.
5. The clients send the header. The stored session holds `seatToken`; it stays in `sessionStorage` until P2.16.
6. Deploy between games: the seats of rooms still live when this ships stop working.
**Acceptance:**
- New tests pass:
  - the token is 43 characters, its hash differs from it, and a wrong token is rejected;
  - a state read with only query parameters → 401;
  - a state read with the bearer header → 200.
- `grep -rn "secret=" src` finds nothing.
- Checked in P1.21: no request URL in browser devtools contains a token.
**Depends on:** P1.07
**Size:** M
**Needs user?** no

### P1.13 — Prove Figma's conditional update is atomic
**Why:** compare-and-set (P1.07) is only safe if Figma's adapter applies `updateOne` with a `where` atomically. ARCHITECTURE "Things to prove" lists this as unproven.
**Files/areas:** none (a check on the Figma preview)
**Steps:**
1. In a Figma Make preview with P1.07 deployed, host a room on one tab and note its code.
2. In another tab's devtools console, run:
   ```js
   const code = 'ABCD' // the room code
   const statuses = await Promise.all(Array.from({ length: 9 }, (_, i) =>
     fetch('/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' },
       body: JSON.stringify({ intent: 'join', roomCode: code, playerName: `Racer ${i}` }) }).then((r) => r.status)))
   console.log(statuses)
   ```
3. Count the `200`s. The host's lobby must show exactly 1 + that number of players. A 503 is allowed; a missing player is not.
4. Repeat 5 times with fresh rooms.
5. Record the results in DECISIONS.md under D-009 and in the Session log.
6. If any run loses a player, CAS is not atomic on Figma.
   - Tell the user.
   - Keep phase 1 to small private tests.
   - Treat P2.10, rooms on Postgres, as the fix.
**Acceptance:** 5 of 5 runs show players = 1 + successful joins.
**Depends on:** P1.07
**Size:** S
**Needs user?** yes (Figma Make preview access)

### P1.14 — Retry-safe actions with `clientActionId`
**Why:** a phone on a flaky network retries a tap, and the server applies it twice. Host phase moves race each other (D-012).
**Files/areas:** `src/lib/roomService.ts`, `src/app/api/rooms/[code]/action/route.ts`, `src/components/PlayerDeviceFrame.tsx`, `src/components/LinkedPartyViews.tsx` (action senders)
**Steps:**
1. Every action body carries a `clientActionId` (a string of up to 64 characters). The client makes it with `crypto.randomUUID()` once per tap and reuses it on retries.
2. The server keeps the last 32 results per seat in `__recentActions` in the wrapper, as `{ id, code? }`. A duplicate ID returns the stored result and the current room, without re-applying the action.
3. Host actions that advance a phase (`START_MATCH`, `CONFIRM_ROUND_OUTCOME`, `SKIP_AFK_PHASE`, `RESOLVE_FORFEIT`, `RETURN_TO_LOBBY`) also send `expectedVersion`, the room version the client saw. If it differs, the server returns 409 `VERSION_CONFLICT` with the room.
**Acceptance:** new tests pass:
- the same `clientActionId` sent twice applies once and returns the same result;
- a stale `expectedVersion` → 409;
- the 33rd ID evicts the oldest.
**Depends on:** P1.07
**Size:** S
**Needs user?** no

### P1.15 — Room lifecycle: catch up all due timeouts, expire idle rooms
**Why:** `evaluateRoomTimeouts` advances only one phase per request, and rooms never expire. The table grows forever, and idle rooms keep accepting joins.
**Files/areas:** `src/lib/roomEngine.ts` `evaluateRoomTimeouts` (883-995), `src/lib/roomService.ts`, `src/app/api/rooms/route.ts` (host)
**Steps:**
1. When a phase ends by timeout, base the next phase's deadline on the old deadline (`ms.phaseEndsAt`), not on `now`. Then loop the phase step until nothing changes, at most 10 times.
2. Keep `lastActionAt` in the wrapper. It is set by actions only, not by presence writes. A room is expired when `now - lastActionAt` exceeds:
   - 30 min in the lobby;
   - 20 min in `playing` or `forfeit`;
   - 15 min in `victory`.
3. Reads, actions, joins and viewer requests on an expired room return 410 `ROOM_EXPIRED`. The client shows "This room has ended".
4. On Figma there are no Schedules, so each room creation deletes up to 5 rooms whose `lastActivityAt` is more than a day old.
**Acceptance:** new tests pass with an injected clock:
- one `evaluateRoomTimeouts` call that jumps past two consecutive deadlines applies both;
- the loop stops at 10;
- lobby + 31 min → 410, and playing + 19 min → still live;
- hosting a room deletes old rooms from the memory repo, at most 5.
**Depends on:** P1.07
**Size:** S
**Needs user?** no

### P1.16 — Bots play fair
**Why:** demo bots know the impostor 65% of the time (`roomEngine.ts:732`), and each bot is minted a secret it never uses.
**Files/areas:** `src/lib/roomEngine.ts` `stepAiBots` (683-880), `ADD_DEMO_BOT` (1047-1073)
**Steps:**
1. Audit every branch of `stepAiBots` for reads of hidden state: `impostorId`, `secretWord`, `truthAnswer`, `isTruth`, `authorId`, and other seats' `directivesByPlayer`.
   - Remove each one, except where the bot holds that knowledge by its role: an innocent bot knows the secret word, and an impostor bot knows it is the impostor.
   - Bot votes pick among the alive candidates using public information only (clues, vote counts) or at random.
2. `ADD_DEMO_BOT` no longer creates a seat token or secret.
3. Whether bots appear in public rooms at all is P3.01.
**Acceptance:** new tests pass:
- 1 human + 3 bots over 300 seeded Fake Olodo rounds: the bots' vote share on the impostor is within ±10 points of chance;
- a bot seat has no token hash.
**Depends on:** P1.12 (the token storage shape)
**Size:** S
**Needs user?** no

### P1.17 — Copy and studio numbers tell the truth
**Why:** the copy says "5 Linked Games" but there are 7 modes. The studio shows invented stats and a hardcoded greeting.
**Files/areas:** `src/components/PlayerDeviceFrame.tsx:562`, `src/components/OpsStudio.tsx` (554-560 KPIs, 564 "Good evening, Dami.", 600 "5 linked modes", 185 latency widget), `src/app/(frontend)/layout.tsx` (description "Ops Studio v1.0")
**Steps:**
1. Replace "5 Linked Games" with a count computed from the linked-mode list (7).
2. In OpsStudio:
   - remove or compute every KPI: "5 multiplayer engines", "100% safe-play verified", "Min 30-word floor" unless the stem check enforces it, and any fake latency;
   - greet the signed-in admin by email, or not at all.
3. Change "100% Safe Play" on the landing page to wording the 5-word filter can back up, until P3.07.
4. Remove "Ops Studio" from the public site description.
**Acceptance:** `grep -rn "5 Linked\|5 linked\|5 multiplayer\|Dami\|100% safe" -i src` finds nothing. Every remaining studio number traces to a computed value, which the Session log notes.
**Depends on:** none
**Size:** S
**Needs user?** no

### P1.18 — Unused settings are marked; the catalog is not capped at 100
**Why:**
- `strictSafePlayMode`, `enableForfeitRandomizer`, `socialSkillsSeconds` and `multiAnswerSeconds` are editable, but no code reads them;
- the catalog loads at most 100 items per collection, so content past 100 silently disappears;
- two defaults also disagree between `GameMechanics.ts` and `catalog.ts`: `hivemindSeconds` is 6 vs 7, and `bombMinFuseSeconds` is 15 vs 16.
**Files/areas:** `src/globals/GameMechanics.ts` (fields 29-44, 109-122), `src/components/OpsStudio.tsx` (mechanics form), `src/lib/serverCatalog.ts` / `src/lib/catalog.ts` (`limit: 100` at 47, 54, 61; `DEFAULT_MECHANICS` 17-38)
**Steps:**
1. For the four unused fields, set `admin.readOnly: true` and `admin.description: 'Not used by the game yet (see PLAN.md P2.24)'`. This only changes the admin display: no field, type or validation changes. In the studio form, show them disabled with the same note.
2. Their meaning is decided in P2.24, and they are wired up in P2.20 and P3.07.
3. Replace `limit: 100` with `pagination: false` for prompts, stems and party packs.
4. Make `DEFAULT_MECHANICS` match the schema `defaultValue`s.
**Acceptance:** `pnpm typecheck` passes. `grep -n "limit: 100" src/lib/*.ts` finds nothing. Checked in P1.21: the studio's prompt count equals the `/admin` list count.
**Depends on:** P1.01
**Size:** S
**Needs user?** no

### P1.19 — Check what Figma view-only users can do in `/admin`
**Why:** every access rule is `req.user?.collection === 'admins'`. If Figma signs view-only collaborators in as admins, they can edit or delete content and read the secret answers (open product question).
**Files/areas:** the eight `isPayloadAdmin` copies in `src/collections/*.ts` and `src/globals/GameMechanics.ts`
**Steps:**
1. The user invites a second Figma account to the Make file with view-only access.
2. That account signs in at `<published site>/admin` and tries to edit a prompt and open a party pack.
3. Record the result in DECISIONS.md (as an open-question answer) and in the Session log.
4. If view-only users can write, an agent adds a follow-up task: restrict admin access to an allowlist of emails held in a Make environment variable, until P2.09 brings real roles. Changing admin access needs the user's OK (AGENTS.md "Auth Modeling").
**Acceptance:** the result is recorded, and a follow-up task exists if needed.
**Depends on:** none
**Size:** S
**Needs user?** yes (a second Figma account, and admin access to the Make file)

### P1.20 — Align the strike-threshold schema limits
**Why:** after P1.04 the code clamps to one value, but the schemas still allow 99 (`GameMechanics.defaultStrikeThreshold`) and 10 (`party-rooms.strikeThreshold`). Changing a validation range needs confirmation (AGENTS.md "Schema Safety").
**Files/areas:** `src/globals/GameMechanics.ts:77-84`, `src/collections/PartyRooms.ts:71-77`, `src/lib/gameLimits.ts`
**Steps:**
1. Check the stored `defaultStrikeThreshold` in `/admin` (Game Mechanics), or with the Figma Make data tooling.
2. Explain the change to the user and ask one yes/no question. If the stored value is above `STRIKE_THRESHOLD.max`, it must first be lowered through the data tooling, or the next save of the global fails validation.
3. On a yes, set both `max` values to `STRIKE_THRESHOLD.max`, imported from `gameLimits.ts`.
**Acceptance:** both schemas import the constant. The admin rejects a value above the max. The user's yes is quoted in the Session log.
**Depends on:** P1.04
**Size:** S
**Needs user?** yes (schema-change confirmation)

### P1.21 — Phase 1 release on Figma Make, with a 3-phone smoke test
**Why:** the phase 1 fixes only count once they run on the real platform. This task collects every check that needs the Figma preview.
**Files/areas:** the Figma Make file; `.figma/make/*` (unchanged)
**Steps:**
1. Confirm that P0.07 (content export) is done, as insurance before deploying.
2. Bring `main` into the Figma Make file.
   - How code moves from this repo into Figma Make is not yet documented.
   - Record the method in ACCOUNTS.md or AGENT_RULES.md the first time it is done.
3. In a Figma Make session, preview the app.
   - Run `figma make verify-deploy` and inspect its route table: `/` must be static (`○`); `/studio` and `/admin` are dynamic (`ƒ`), which is expected.
   - Visit every public route.
4. Run the smoke list on the preview:
   1. The page source of `/` contains none of three secret words taken from `seed/party-packs.json`.
   2. Anonymous `GET /api/party-packs` and `/api/audit-logs` → 403; `GET /api/rooms` → 405.
   3. `/` has no studio button; anonymous `/studio` → `/admin/login`; a signed-in admin sees the studio, and its prompt count matches `/admin`.
   4. With 3 phones + 1 TV, host, join, and attach the TV by code only. Play one round of each of the 7 modes, including one forfeit and one elimination.
   5. The host phone, idle for 2 minutes in the lobby, stays host. A host whose phone is locked for 25 s hands the host role to the most recent active player.
   6. Devtools Network: no request URL contains a seat or viewer token.
   7. Two rooms started back to back get different round-1 content (if there are at least 2 packs per mode).
   8. A join after the match starts is refused; a refreshed phone gets its seat back.
   9. The studio cannot save a strike threshold above the max.
   10. P1.13's parallel-join check.
5. Publish, then repeat items 1–6 on the published URL.
**Acceptance:** every smoke item passes on the published site. The results, item by item, are in the Session log.
**Depends on:** P0.07, P1.01–P1.20
**Size:** S
**Needs user?** yes (Figma Make access, Publish, real phones)

---

### P1.22 — Deal the next round when every failing player is gone

**Why:** A room gets stuck: if every failing player was removed, `triggerStrikeForfeit` only adds 1 to `round`, and every request runs the 10-step timeout cap.

**Files/areas:** `src/lib/roomEngine.ts` `triggerStrikeForfeit`, `evaluateRoomTimeouts`

**Steps:**

1. Pass the catalog (or a deal callback) into `triggerStrikeForfeit`.
2. When no valid failing ids remain, deal the next round instead of bumping `round` alone.
3. Add a test: remove the jury hot seat mid-round, let the timer expire, expect one new round and one version bump.

**Acceptance:** The new test passes; `roomService.test.ts` cap test still passes; `pnpm test` green.

**Depends on:** none

**Size:** S

**Needs user?** no

*Added 2026-11-27 from the phase 1 agent reports.*

### P1.23 — Removing a key player mid-round keeps the round playable

**Why:** Removing the current speaker, bomb holder, impostor or hot seat mid-round stalls or breaks the round.

**Files/areas:** `src/lib/roomEngine.ts` `REMOVE_PLAYER`, mode states

**Steps:**

1. For each mode, decide the fair outcome when the key seat is removed (advance the speaker, pass the bomb, end the round with no strike, move the hot seat).
2. Record the choice in DECISIONS.md (G entry).
3. Add one test per mode.

**Acceptance:** A test per mode removes the key seat and the room keeps playing.

**Depends on:** P1.22

**Size:** M

**Needs user?** no

*Added 2026-11-27 from the phase 1 agent reports.*

### P1.24 — Late jury votes cannot land on the next round

**Why:** A juror vote sent after a VALID verdict applies to the freshly dealt next round.

**Files/areas:** `src/lib/roomEngine.ts` `JURY_VERDICT`, `src/components/LinkedPartyViews.tsx` jury buttons

**Steps:**

1. Send the `round` (or `expectedVersion`) the vote was cast in.
2. Reject votes for a different round with `PHASE_MISMATCH`.

**Acceptance:** A test: VALID verdict, then a late vote with the old round is rejected and the new round is untouched.

**Depends on:** none

**Size:** S

**Needs user?** no

*Added 2026-11-27 from the phase 1 agent reports.*

### P1.25 — Hide buttons a seat cannot use

**Why:** After P1.09/P1.10 some buttons now only return errors: CONFIRM (non-host), REROLL_FORFEIT (non-failing seats), CALL_CAP (previous holder).

**Files/areas:** `src/components/LinkedPartyViews.tsx` (~467, ~862, ~949, ~1055, ~1171, ~1226)

**Steps:**

1. Show each button only to seats that `ACTION_RULES` allows.
2. Show a short "waiting for the host" note instead where useful.

**Acceptance:** Reading the code: every action button is gated by the same rule as the engine; manual check on the preview in P1.21.

**Depends on:** none

**Size:** S

**Needs user?** no

*Added 2026-11-27 from the phase 1 agent reports.*

### P1.26 — Studio slider ranges match the schema

**Why:** Studio sliders (e.g. bluff 12–40) disagree with the schema and the action (10–45), the same class of bug as P1.04.

**Files/areas:** `src/components/OpsStudio.tsx` mechanics form, `src/app/(frontend)/actions.ts`, `src/globals/GameMechanics.ts`

**Steps:**

1. Move each timer range into `src/lib/gameLimits.ts`.
2. Use it in the form, the action clamp and (after user confirmation) the schema.

**Acceptance:** `gameLimits.test.ts` covers each range; grep finds no literal ranges in the form or action.

**Depends on:** none

**Size:** S

**Needs user?** no

*Added 2026-11-27 from the phase 1 agent reports.*

### P1.27 — Stop inventing stem statistics

**Why:** Stems schema defaults (`chokeRate` 48, `attemptsCount` 8400) are made up and nothing records real choke rates.

**Files/areas:** `src/collections/Stems.ts`, `src/components/OpsStudio.tsx` Hesitation Board

**Steps:**

1. Ask the user: remove the fields, default them to 0, or start recording real attempts.
2. Apply the chosen option (schema change needs confirmation).

**Acceptance:** No invented numbers appear in the studio or the admin.

**Depends on:** user decision

**Size:** S

**Needs user?** yes (schema change)

*Added 2026-11-27 from the phase 1 agent reports.*

## Phase 2 — Move to Vercel + Neon, then build the real web product

**Goal:**
- The app runs on Vercel with Neon Postgres and Vercel Blob, and can run locally and build in CI.
- Rooms live in their own table.
- Every client uses one versioned `/api/v1`.
- The single tabbed page becomes real routes with a full-screen phone layout.
- Content editing moves to the Payload admin with roles and drafts.

**Exit gate:**
- Production serves from Vercel, and Figma Make no longer serves players.
- `docker compose up -d && pnpm payload migrate && pnpm dev` works on a fresh clone with seeded content.
- CI runs migrations, the migration-drift check and `pnpm build`, and every pull request gets a preview on its own Neon branch.
- No client calls `/api/rooms/*`; everything goes through `/api/v1`, and CI emits `openapi.json`.
- `next build` lists `/`, `/play`, `/join/[code]`, `/room/[code]` and `/tv/[code]` as static, and `/studio` as dynamic.
- An unchanged room poll returns 304.
- Admins sign in with Payload login and roles. Content is edited in `/admin` with drafts, and the studio has no content editors left.
- Pass & Play runs on a tested pure reducer, and the Classic Deck has real players and an end screen.

**Rough size:** ~30–40 developer-days. The move itself (P2.01–P2.11) is ~5–8.

**Starts when:** D-007 is Accepted (P0.08). Tag the last Figma-compatible commit `figma-final` before P2.02 merges. From then on `main` no longer runs on Figma Make, and an emergency Figma fix is made from that tag.

### P2.01 — Create the hosting accounts
**Why:** the move needs Vercel, Neon (through the Vercel Marketplace), Vercel Blob and Resend (D-007).
**Files/areas:** none in the repo; [ACCOUNTS.md](ACCOUNTS.md)
**Steps:**
1. The user creates or confirms:
   - the Vercel account (Pro);
   - the Neon integration, installed from the Vercel Marketplace;
   - the Resend account;
   - the domain to use.

   Names and owners are in ACCOUNTS.md.
2. Choose the production domain, which QR codes and app links depend on.
3. Record in ACCOUNTS.md which account owns each service. Values go in env stores only (AGENT_RULES.md §10).
**Acceptance:** ACCOUNTS.md marks each account as created, with its owner.
**Depends on:** P0.08
**Size:** S
**Needs user?** yes (accounts and billing)

### P2.02 — Payload on Postgres and Vercel Blob
**Why:** replace `buildFigmaConfig()` with Payload's own config on our own database (D-007, D-008).
**Files/areas:** `src/payload.config.ts`, `package.json`, `pnpm-lock.yaml`, `next.config.ts` (images), `src/collections/Media.ts`
**Steps:**
1. Create the local tag `git tag figma-final <last phase-1 commit>`. Pushing the tag needs the user's OK.
2. Install, at the exact beta in use: `@payloadcms/db-postgres@4.0.0-beta.11` and `@payloadcms/storage-vercel-blob@4.0.0-beta.11`. Not `db-vercel-postgres`.
3. Remove `@payloadcms/figma` and `@payloadcms/plugin-mcp`.
4. Change `src/payload.config.ts` to use `buildConfig` with:
   - `secret: process.env.PAYLOAD_SECRET`;
   - `db: postgresAdapter({ pool: { connectionString: process.env.DATABASE_URL }, idType: 'uuid', push: false, migrationDir })`;
   - `editor: lexicalEditor()` (Payload 4 removed the `sharp` option; image resizing would need `@payloadcms/transformer-sharp` under `upload.transformers`, not added because Figma had none);
   - `graphQL: { disable: true }`;
   - `storage: [vercelBlobStorage({ collections: { media: { disablePayloadAccessControl: true } }, token: process.env.BLOB_READ_WRITE_TOKEN })]` (Payload 4 takes storage adapters under `storage`, not `plugins`).

   Keep the collections, globals, i18n, localization and `typescript.outputFile`.
5. Media URLs become Blob URLs. Use Next's default image loader with `images.remotePatterns` for the Blob host, replacing `figma-image-loader.ts` (deleted here, since its package is gone).
**Acceptance:** `pnpm typecheck` and `pnpm test` pass. `pnpm payload generate:types` keeps string IDs in `src/payload-types.ts`. The app boots against Postgres in P2.03.
**Depends on:** P2.01
**Size:** M
**Needs user?** no

### P2.03 — Local development on Docker Postgres, migrations in the build
**Why:** nobody can run the app locally today. Migrations must gate every deploy.
**Files/areas:** new `docker-compose.yml`, new `.env.example`, `.gitignore`, new `src/migrations/`, `package.json` scripts, `README.md` (setup section)
**Steps:**
1. `docker-compose.yml` runs `postgres:17` with a named volume.
2. `.env.example` lists names only:
   - `DATABASE_URL`, `DATABASE_URL_UNPOOLED`;
   - `PAYLOAD_SECRET`, `BLOB_READ_WRITE_TOKEN`, `RESEND_API_KEY`;
   - `SENTRY_DSN`, `CRON_SECRET`;
   - `PUBLIC_WEB_ORIGIN`.
3. In `.gitignore`, add `!.env.example` right after `.env*`.
4. Run `pnpm payload migrate:create initial` and commit `src/migrations/`.
5. The production build command becomes `pnpm payload migrate && pnpm build`, set in `vercel.ts` (P2.07).
6. Write the local setup steps into `README.md`.
**Acceptance:** on a fresh clone, these work in order:
1. `docker compose up -d`;
2. copy `.env.example` to `.env` and fill in the local values;
3. `pnpm payload migrate`;
4. `pnpm dev`: `/admin` shows create-first-user, and `/` renders its empty states without errors;
5. `pnpm build` succeeds.
**Depends on:** P2.02
**Size:** M
**Needs user?** no (ask the user if Docker Desktop is not installed)

### P2.04 — Remove Figma-only code and rules
**Why:** Figma-specific code defeats the CSP (custom HTML injector), sends Figma IDs to the browser, and keeps dead routes alive.
**Files/areas:**
- `src/app/.well-known/oauth-protected-resource/`
- `src/app/(payload)/api/graphql/route.ts`, `src/app/(payload)/api/graphql-playground/route.ts`
- `src/app/(frontend)/.figma/make/[asset]/route.ts`, `.figma/`, `figma-image-loader.ts`
- `src/lib/make-custom-code.tsx`, `src/lib/make-site-settings.ts`, `src/app/(frontend)/layout.tsx`
- `next.config.ts` (`env` block 58-72, `allowedDevOrigins`, `serverActions.allowedOrigins`, `output: 'standalone'`)
- `package.json` (`name`, `dev` host flags), `.gitignore` (Figma entries)
- `AGENTS.md`, `docs/AGENT_RULES.md` §6.6 and §8
**Steps:**
1. Delete the files above.
2. `layout.tsx` gets static metadata and no injected head or body code. Drop the Google Analytics script until P3.11 decides on analytics.
3. In `next.config.ts`, remove the `FIGMA_*` `env` entries. `NEXT_PUBLIC_SITE_URL` comes from `PUBLIC_WEB_ORIGIN`.
4. Rename the package to `olodo-uprising`.
5. Rewrite the Figma Make sections of `AGENTS.md` and AGENT_RULES.md §6.6 and §8 for the new platform: Vercel, Neon, migrations, `payload migrate:create`. Log the change in DECISIONS.md.
**Acceptance:**
- `grep -rni "figma" src next.config.ts package.json` finds no code references.
- `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
- The page source of `/` contains no `FIGMA_` string.
**Depends on:** P2.03
**Size:** M
**Needs user?** no

### P2.05 — Versions and drafts on content
**Why:** editors need drafts and history, and the seed must write published documents from the start, so no backfill is needed later (D-014).
**Files/areas:** `src/collections/Prompts.ts`, `Stems.ts`, `PartyPacks.ts`, `src/globals/GameMechanics.ts`, `src/hooks/revalidateCatalog.ts`, `src/lib/catalog.ts`, `src/lib/serverCatalog.ts`
**Steps:**
1. Add `versions: { drafts: true, maxPerDoc: 25 }` to the four content configs, then `pnpm payload migrate:create drafts`.
2. Catalog reads stay published-only. `draft: false` alone is not enough: a never-published draft lives in the main table with `_status: 'draft'`, so public `read` access and the trusted pack read filter on `_status` (D-043).
3. The revalidation hooks skip drafts and fire on publish, unpublish and delete.
**Acceptance:** locally, saving a draft prompt leaves `/play` (today `/`, until P2.17) unchanged on a fresh request, and publishing it shows the change. The migration is committed.
**Depends on:** P2.03
**Size:** S
**Needs user?** no

### P2.06 — Idempotent seed script
**Why:** every environment, whether local, preview or production, needs the exported content.
**Files/areas:** new `scripts/seed.ts`, `seed/*.json` (from P0.07), `src/hooks/revalidateCatalog.ts` (audit hook: honour `context.skipAudit`)
**Steps:**
1. `scripts/seed.ts` runs with `pnpm payload run scripts/seed.ts` and upserts:
   - prompts and party packs by `code`;
   - stems by `letters`;
   - tags and folders by name.
2. It uploads media from `seed/media/` and updates the `game-mechanics` global.
3. It writes `_status: 'published'` and uses `context: { disableRevalidate: true, skipAudit: true }`.
4. It drops `id`, `createdAt` and `updatedAt` from the input, and never touches rooms, admins or audit logs.
5. It prints created, updated and unchanged counts per collection.
**Acceptance:** two runs against a fresh local database both end with the counts recorded in P0.07, and the second run reports 0 created. `pnpm test` covers the mapping from export rows to upsert data.
**Depends on:** P0.07, P2.05
**Size:** M
**Needs user?** no

### P2.07 — Vercel project, environments and preview databases
**Why:** each pull request needs a preview on its own Neon branch, and production needs its own secrets (ARCHITECTURE "Environments").
**Files/areas:** new `vercel.ts` (`@vercel/config`), Vercel project settings, ACCOUNTS.md
**Steps:**
1. Link the GitHub repo to a Vercel project. The user installs the Vercel GitHub app.
2. Turn on the Neon–Vercel integration with a branch per preview, and clean up branches of closed pull requests.
3. Create two Blob stores, one for production and one for previews.
4. `vercel.ts` sets the framework, Node 24, and the build command `pnpm payload migrate && pnpm build`.
5. Add the env vars per environment with `vercel env add`, marked sensitive. `PAYLOAD_SECRET` differs between production and preview.
6. Turn on Deployment Protection for previews, because a preview's `/admin` would otherwise be public.
7. Turn on Git LFS in the project settings if the build needs LFS files.
**Acceptance:**
- A test pull request gets a preview URL whose database is its own Neon branch (check the branch list).
- The preview asks for Vercel auth.
- `vercel env ls` shows every name from `.env.example` in each environment.
**Depends on:** P2.01, P2.03
**Size:** M
**Needs user?** yes (Vercel and GitHub app installs, secret values)

### P2.08 — CI builds and checks migrations
**Why:** CI cannot build today, and a schema change without a migration would break production (D-004).
**Files/areas:** `.github/workflows/ci.yml` (remove the `shortcut:` comment, which wrongly says phase 3)
**Steps:**
1. Add a `postgres:18` service (the Neon major version, D-039; the plan first said 17) and a throwaway `PAYLOAD_SECRET` generated per run.
2. After the tests:
   1. `pnpm payload migrate`;
   2. `pnpm payload migrate:create drift-check --skip-empty`, then fail if `git status --porcelain -- src/migrations` is not empty (`git diff` alone misses the new, untracked migration files);
   3. `pnpm build`.
3. Check out with `lfs: true` if the build needs LFS files. (Not needed in P2.08: `git lfs ls-files` is empty; P2.18 and P4.05 add LFS icons.)
**Acceptance:** CI is green on `main` with the build step (until the D-040 merge: on `phase2-hosting-move`). A test branch that adds a field without a migration fails the drift check.
**Depends on:** P2.03
**Size:** S
**Needs user?** no

### P2.09 — Admin login, roles and a tamper-proof audit log
**Why:** Figma sign-in goes away with the move. Every editor is a full admin today, and anyone with access can rewrite or delete audit entries (D-014).
**Files/areas:**
- the eight `isPayloadAdmin` copies (`src/collections/Admins.ts`, `AuditLogs.ts`, `Media.ts`, `PartyPacks.ts`, `PartyRooms.ts`, `Prompts.ts`, `Stems.ts`, `src/globals/GameMechanics.ts`)
- new `src/access/hasRole.ts`
- `src/hooks/revalidateCatalog.ts` (audit writes)
- `src/payload.config.ts` (email)
- new migration
**Steps:**
1. `hasRole(...roles)` returns a Payload `Access`. Field-level variants replace all eight copies.
2. In `Admins`:
   - add `roles`: a select with `hasMany` (`admin`, `editor`, `operator`), `saveToJWT: true`, optional, default `['editor']`;
   - only `admin` may change roles or create admins;
   - set `auth: { maxLoginAttempts: 5, lockTime: 600000 }`.
3. Access matrix:

   | Collection or global | Who | Can |
   | --- | --- | --- |
   | `party-packs` | editor, admin | read and edit |
   | `party-packs` | operator | read |
   | `audit-logs` | admin, operator | read |
   | `party-rooms` and `match-summaries` | admin, operator | read |
   | `admins` | admin | everything |
   | prompts, stems, media | public | read, published versions only |
   | prompts, stems, media | editor, admin | write |
   | `game-mechanics` | operator, admin | update |

4. Password-reset email goes out through Resend (the `@payloadcms/email-resend` adapter at the same beta; check that it exists on npm before adding it), from an address on the production domain.
5. Audit log:
   - entries are written only by hooks, with `overrideAccess`; API `create` is `() => false`;
   - deletes and role changes are logged too;
   - each entry stores `actor` (a relationship to admins) and `actorEmail`;
   - a migration adds a Postgres trigger that rejects `UPDATE` and `DELETE` on the audit table.
**Acceptance:**
- Unit tests for `hasRole` pass.
- Locally:
  - an editor cannot open Admins;
  - an operator cannot edit a prompt;
  - the 6th wrong password locks the account;
  - a reset email is sent (Resend test mode);
  - `UPDATE` on the audit table fails in `psql`.
**Depends on:** P2.03
**Size:** L
**Needs user?** no

### P2.10 — Rooms move to a `live_rooms` table
**Why:** rooms are short-lived, write-heavy and hold player secrets, which suits neither CMS hooks nor the admin UI. A single SQL compare-and-set write is atomic (D-009).
**Files/areas:** new migration, `src/lib/roomStore.ts` (new `postgresRoomRepo`), `src/lib/roomService.ts`, new `src/collections/MatchSummaries.ts`, `src/payload.config.ts`
**Steps:**
1. A migration creates two tables:
   - `live_rooms (code text primary key, version int not null, status text not null, state jsonb not null, expires_at timestamptz not null, created_at, updated_at)`, with an index on `expires_at`;
   - `room_presence (code text, seat_id text, last_seen_at timestamptz, primary key (code, seat_id))`.
2. `postgresRoomRepo` uses `payload.db.drizzle`:
   - `UPDATE live_rooms SET … WHERE code = $1 AND version = $2 RETURNING version`;
   - expiry is stored, so `expires_at` replaces the `lastActionAt` computation.
3. Presence becomes an upsert into `room_presence`, throttled to every 5 s and never touching `version`. Failover reads it.
4. New `match-summaries` collection: mode, player count, rounds, winner name, start and end times, engine version. No tokens. It is written at `victory` and read by admins and operators.
5. The routes switch to the Postgres repo. Keep `party-rooms` registered but unused; P2.11 removes it.
6. Run the same `RoomRepo` contract tests against the memory repo and, in CI, against Postgres.
**Acceptance:**
- The contract tests pass on both repos.
- In CI, 20 parallel `updateIfVersion` calls on one row give exactly one success.
- No code reads `party-rooms`: `grep -rn "'party-rooms'" src` matches only the collection file and the config.
**Depends on:** P2.03, P2.08
**Size:** L
**Needs user?** no

### P2.11 — Cut over from Figma Make to Vercel
**Why:** to move players, content and admins to the new platform in one planned step (D-007).
**Files/areas:** `seed/`, `src/payload.config.ts`, `src/collections/PartyRooms.ts`, the Figma Make file, DNS
**Steps:**
1. The user freezes content edits in Figma.
2. Repeat P0.07 to refresh `seed/` and commit the diff.
3. With the user's yes, remove `party-rooms` from the config and add its migration. This is a schema delete; no production data exists for it yet.
4. Merge to `main`, and Vercel migrates production.
5. Run the seed against production: the user pulls the env with `vercel env pull`.
6. The user creates the first admin through `/admin` create-first-user, then invites the editors with their roles.
7. Add the domain in Vercel (DNS is done by the user) and set `PUBLIC_WEB_ORIGIN`.
8. Run the P1.21 smoke items 1–8 on production.
9. Point players away from the Figma site: publish a notice or link there if Figma allows. Then archive the Make file.
10. Record "done" for D-007 in DECISIONS.md.
**Acceptance:**
- The production domain serves the game.
- The `/admin` counts match the seed counts.
- The smoke items pass, with results in the Session log.
- The Figma site no longer hosts games.
**Depends on:** P2.02–P2.10
**Size:** M
**Needs user?** yes (freeze, approval, DNS, first admin)

### P2.12 — Folder boundaries: shared, server, client
**Why:** the mobile build must bundle the player screens without Next.js or server code (D-013).
**Files/areas:**
- `src/types/olodo.ts` → `src/shared/contract/types.ts`
- `src/lib/roomEngine.ts` and its test → `src/server/engine/`
- `src/lib/roomStore.ts` and `roomService.ts` → `src/server/rooms/`
- player screens → `src/client/`: `PlayerDeviceFrame.tsx`, `LinkedPartyViews.tsx`, `TvStageView.tsx`, `ArcadePrimitives.tsx`, `arcadeAudio.ts`, `qrEncoder.ts`
- `OpsStudio.tsx` → `src/app/(frontend)/studio/_components/`
- `tsconfig.json`
**Steps:**
1. Move the files and update the imports. Do not leave re-export shims.
2. Add `src/boundaries.test.ts`, which scans import statements: files under `src/client/**` must not import `next/*`, `payload`, `@payload-config` or `src/server/**`.
3. Replace any `next/*` use in client screens through the platform layer (P2.16) or plain elements.
**Acceptance:** the boundary test passes, and so do `pnpm typecheck`, `pnpm test` and `pnpm build`.
**Depends on:** P2.04, P2.10
**Size:** M
**Needs user?** no

### P2.13 — Engine refactor: injected randomness and clock, versioned state
**Why:** the engine must be deterministic in tests, portable (no `node:crypto`), and able to snapshot content per match.
**Files/areas:** `src/server/engine/roomEngine.ts`, `src/server/engine/roomEngine.test.ts`, `src/server/rooms/roomService.ts`
**Steps:**
1. Every engine function takes `ctx = { now, random }`.
   - `random` defaults to Web Crypto; tests pass a seeded PRNG.
   - Remove `import crypto from 'node:crypto'`.
2. Move ID and token minting into `roomService.ts`.
3. At `START_MATCH`, snapshot the content needed for the match (packs, stems, prompts) and the deck into room state. Later rounds no longer read the live catalog.
4. Add `engineVersion` and `schemaVersion` to stored state, and reject states with an unknown version.
5. Target shape: `reduce(state, seat, action, ctx) → { state, events, rejection }`, plus `tick(state, ctx)`, `nextDeadline(state)` and `project(state, viewer)`.
6. Extend `src/boundaries.test.ts`: `src/server/engine/**` must not import `next`, `payload` or `node:*`.
**Acceptance:**
- All engine tests pass with a fixed seed, and the same seed gives the same game.
- The boundary test passes.
- A content edit mid-match does not change the running match (test).
**Depends on:** P2.12
**Size:** L
**Needs user?** no

### P2.14 — `/api/v1` contract with zod schemas and stable errors
**Why:** the web app and the store apps need one backward-compatible contract (D-012).
**Files/areas:** new `src/shared/contract/api.ts`, new `src/app/api/v1/**`, `src/app/api/rooms/**` (deleted at the end), new `scripts/openapi.ts`, `.github/workflows/ci.yml`, `src/globals/GameMechanics.ts` (minimum client version, an additive field)
**Steps:**
1. Add `zod@4`. Write request and response schemas for every route and every action type.
2. Add the routes from ARCHITECTURE "API v1":
   - `POST /api/v1/rooms`;
   - `POST /rooms/{code}/seats`, `DELETE /rooms/{code}/seats/me`;
   - `POST /rooms/{code}/viewers`;
   - `GET /rooms/{code}/state`, `GET /rooms/{code}/stage`;
   - `POST /rooms/{code}/actions`;
   - `GET /meta` (server time, and minimum client version per platform).
3. Errors take the form `{ error: { code, message, retryable }, room? }`, using the stable codes in ARCHITECTURE. A `429` carries `Retry-After`.
4. Parse and log `X-Olodo-Client` (for example `web/1.0.0`).
5. Switch all web clients to v1, then delete `src/app/api/rooms/**`.
6. `scripts/openapi.ts` writes `openapi.json` (OpenAPI 3.1, using `z.toJSONSchema`). CI uploads it as an artifact.
7. Compatibility rule (D-012): changes are additive only, and fields are never removed or retyped.
**Acceptance:**
- Contract tests pass: every route answers 400 `INVALID_REQUEST` to a malformed body, and every action type round-trips its schema.
- `grep -rn "/api/rooms" src` finds nothing.
- CI produces `openapi.json`.
**Depends on:** P2.13
**Size:** L
**Needs user?** no

### P2.15 — Cheap polling: 304 replies and timed bomb urgency
**Why:** polling every second costs about $2,200 a month at 1,000 rooms. Answering "unchanged" when nothing changed cuts that by about 35% (D-010).
**Files/areas:** `src/server/engine/roomEngine.ts` (bomb urgency in `project`, today `projectRoomForPlayer` at ~1533), `src/app/api/v1/rooms/[code]/state/route.ts`, `stage/route.ts`
**Steps:**
1. Make bomb urgency (`steady`, `hot`, `critical`) a stored stage with its own deadlines, advanced by `tick` with a version bump, so the projection no longer depends on the clock.
2. `GET /state` and `GET /stage` send `ETag: "v<version>"` and answer `If-None-Match` with 304. Use `Cache-Control: private, no-store`.
3. A 304 still records presence, at most once per 5 s.
**Acceptance:**
- A new test: two reads with no change in between → the second is 304.
- Urgency changes bump `version` (test with an injected clock).
- A local measurement of 60 s of idle lobby polling shows mostly 304s (note it in the Session log).
**Depends on:** P2.14
**Size:** M
**Needs user?** no

### P2.16 — `useRoom` hook, platform layer, saved seats
**Why:** one hook hides the transport, so WebSockets later change nothing above it. The mobile apps need the same hook.
**Files/areas:** new `src/client/room/useRoom.ts`, new `src/client/room/pollingTransport.ts`, new `src/client/platform/` (web implementation), `src/client/PlayerDeviceFrame.tsx` (polling at ~247-253), `src/client/TvStageView.tsx` (~105)
**Steps:**
1. `useRoom(code)` returns `{ room, status, send }`.
   - `status` is one of `connecting`, `live`, `reconnecting`, `offline`, `gone` or `removed`.
   - `send(action)` adds a `clientActionId`, plus `expectedVersion` for host phase moves.
2. The polling transport:
   - polls every 1 s in timed phases and every 2.5 s otherwise;
   - never overlaps requests;
   - pauses while `document.hidden`;
   - backs off 1 → 2 → 4 → 8 s on errors;
   - ignores replies older than the room version it holds.
3. The platform layer interface covers storage, sound, haptics, keep-awake, share and QR scan. The web implementation uses `localStorage` for the seat token (replacing `sessionStorage`), so seats survive closing the tab.
4. Do not keep optimistic game state. Buttons show their own pending state.
**Acceptance:** unit tests with a fake transport and fake timers cover no overlap, the hidden-tab pause, backoff, stale-reply discard and status changes. After a refresh, a phone keeps its seat (local check).
**Depends on:** P2.15
**Size:** M
**Needs user?** no

### P2.17 — Real routes and `/join/[code]` links
**Why:** everything is one page with tabs today. QR codes need a stable `/join/ABCD` target for both web and app links.
**Files/areas:** `src/app/(frontend)/page.tsx`, new `play/`, `join/`, `room/`, `tv/`, `studio/lab/` route folders under `src/app/(frontend)/`, `src/client/OlodoExperience.tsx` (deleted), `src/client/LinkedPartyViews.tsx:243` (`?room=` QR), `next.config.ts` (rewrites)
**Steps:**
1. Add the routes:

   | Route | What it is |
   | --- | --- |
   | `/` | Static landing page, with no catalog |
   | `/play` | Pass & Play, with the public catalog |
   | `/join/[code]` | Name entry |
   | `/room/[code]` | A player's phone |
   | `/tv/[code]` | The TV view |
   | `/studio` | Already exists |
   | `/studio/lab` | The multi-phone simulator, moved from the home page |

2. Keep the `[code]` pages static. Rewrite `/join/:code`, `/room/:code` and `/tv/:code` to static shells that read the code on the client. Check the approach against the Next.js docs, because the route table must not show `ƒ`.
3. QR codes and share links use `${PUBLIC_WEB_ORIGIN}/join/<code>`. Old `/?room=XXXX` links redirect to `/join/XXXX`.
4. Delete `OlodoExperience.tsx`'s tab switcher.
**Acceptance:**
- In the `next build` route table, `/`, `/play`, `/join/[code]`, `/room/[code]` and `/tv/[code]` are static and `/studio` is dynamic.
- `/?room=ABCD` redirects.
- A scanned QR code opens `/join/ABCD`.
**Depends on:** P2.16
**Size:** M
**Needs user?** no

### P2.18 — Full-screen phone layout on Tailwind tokens, installable PWA
**Why:** the UI sits inside a fake phone bezel. 4,389 lines of hand-written CSS load everywhere. The game should install to a home screen before native work starts.
**Files/areas:** `src/app/(frontend)/styles.css`, `src/client/PlayerDeviceFrame.tsx` (bezel), new `src/app/(frontend)/studio/studio.css`, new `src/app/manifest.ts` and icons under `public/`, `src/client/arcadeAudio.ts`
**Steps:**
1. Move the colour tokens into Tailwind v4 `@theme`, and add type, spacing and radius tokens.
2. Rewrite each screen in utilities as you touch it, and delete CSS once nothing uses it.
3. Remove the bezel.
   - On phones: full screen, with `100dvh` and `env(safe-area-inset-*)`.
   - On desktop: a centred column.
4. Studio CSS (about 1,550 lines) loads only under `/studio`, and the simulator's CSS only under `/studio/lab`.
5. Add `manifest.ts` (standalone display, theme colours, 192 and 512 px icons). PNG icons go through Git LFS by `.gitattributes`.
6. Add an offline service worker for `/play` only if it is cheap.
7. Audio: one first-tap listener unlocks Web Audio, and sounds caused by poll results play only after that unlock. Today iOS stays silent.
**Acceptance:**
- `/` loads no studio CSS (check the built CSS chunks).
- `/play` passes Chrome's installability check.
- On an iPhone and an Android phone there is no bezel, no horizontal scroll and no content under the notch (screenshots in the Session log).
- Sounds play on iOS after the first tap.
**Depends on:** P2.17
**Size:** L
**Needs user?** no

### P2.19 — Accessibility pass
**Why:** party games are played by everyone, often in bright rooms on small screens (AGENT_RULES.md §13.4).
**Files/areas:** `src/client/**`, `src/app/(frontend)/layout.tsx` (viewport), `RulesDrawer` and modals in `src/client/PlayerDeviceFrame.tsx`
**Steps:**
1. Text is at least 12 px.
2. Focus is visible.
3. `prefers-reduced-motion` turns off shakes and flashes.
4. Use real `<dialog>` for drawers and modals.
5. An `aria-live` region announces phase changes.
6. Every control has a label.
7. The viewport allows zoom (no `maximum-scale` or `user-scalable=no`).
**Acceptance:** Lighthouse accessibility scores at least 95 on `/`, `/play`, `/join/[code]` and `/room/[code]`. A keyboard-only run through host, join and one round works.
**Depends on:** P2.18
**Size:** M
**Needs user?** no

### P2.20 — Pass & Play as a pure reducer
**Why:** Pass & Play lives in React state, with `setInterval` timers that drift, no tests, and nothing saved across a reload.
**Files/areas:** new `src/shared/game/passAndPlay.ts` and test, `src/client/PlayerDeviceFrame.tsx` (`WordSetupScreen` 749, `PromptSetupScreen` 869, `LocalWordPlay` 985, `LocalPromptPlay` 1139, timers at ~1019 and ~1168)
**Steps:**
1. A pure reducer covers setup, turns, strikes, forfeits and victory, with seeded randomness.
2. Timers store `deadlineAt`, and the remaining time is computed from the clock.
3. Use `socialSkillsSeconds` and `multiAnswerSeconds` as decided in P2.24.
4. Save the state through the platform storage after each action, and resume it on reload.
5. The components only dispatch actions and render state.
**Acceptance:**
- Reducer tests cover a full word game and a full prompt game to victory, with no drift (a fake clock jumps 10 s and the remaining time is exact).
- Reload resumes a game in progress (local check).
- No `setInterval` is used for game time.
**Depends on:** P2.12, P2.24
**Size:** M
**Needs user?** no

### P2.21 — Finish the Classic Deck
**Why:** Pass & Play has hardcoded players ("Tobi, Sarah, Kwame, Maya"), and the prompt game has no end screen.
**Files/areas:** `src/client/PlayerDeviceFrame.tsx` (139, 167, 762), `LocalVictoryScreen` (1344), `src/shared/game/passAndPlay.ts`
**Steps:**
1. Add player name entry for 2–10 players, empty by default, with names checked by the safety filter.
2. Add an end screen for both decks, showing ranking, strikes, "Play again" with the same players, and "New players".
**Acceptance:** `grep -rn "Tobi\|Sarah\|Kwame\|Maya" src/client` finds nothing outside tests and the lab. Reducer tests reach the end state, and the end screen renders it.
**Depends on:** P2.20
**Size:** S
**Needs user?** no

### P2.22 — Content editing in the Payload admin
**Why:** the studio's content editors duplicate `/admin` with weaker validation, and their limits disagree with the schema's (D-014).
**Files/areas:** `src/app/(frontend)/actions.ts`, `src/app/(frontend)/studio/_components/OpsStudio.tsx` (prompt, stem, pack and mechanics editors), `src/collections/*`, `src/lib/stemDictionary.ts`
**Steps:**
1. Delete the studio's content editors and their server actions. Keep only live-operations actions.
2. Studio buttons link to the matching `/admin/collections/...` pages.
3. Make sure the stem density check (`evaluateStemDensity`) runs as a `Stems` collection validation or hook, not only in `actions.ts`.
4. Add CSV import for prompts and stems with `@payloadcms/plugin-import-export` at the same beta (check that it exists on npm first). Admin and editor roles only.
**Acceptance:**
- `actions.ts` holds no content mutations.
- Locally, an editor creates, drafts and publishes a prompt in `/admin`, and a CSV of 3 prompts imports.
- A stem below the density floor is rejected in `/admin`.
**Depends on:** P2.05, P2.09
**Size:** M
**Needs user?** no

### P2.23 — `/studio` keeps live operations, with real numbers
**Why:** operators need live room visibility and tools, not invented KPIs.
**Files/areas:** `src/app/(frontend)/studio/**`, `src/lib/studioData.ts`, `live_rooms`, `room_presence`, `match-summaries`
**Steps:**
1. KPIs are computed from data:
   - active rooms by mode;
   - connected seats (presence within 15 s);
   - games today and average rounds (from `match-summaries`).
2. A room list shows code, status, player count and age. An operator can end a room through a new operator-only endpoint, and the action is audited.
3. The stem lab checks stem density with `stemDictionary.ts`.
4. `/studio/lab` keeps the multi-phone simulator.
5. Access is for operators and admins only.
**Acceptance:** each KPI equals the matching SQL count on a seeded local database (noted in the Session log). `grep -rn "verified\|Good evening\|multiplayer engines" "src/app/(frontend)/studio"` finds nothing.
**Depends on:** P2.09, P2.10, P2.17
**Size:** M
**Needs user?** no

### P2.24 — Decide the open game rules
**Why:** several rules have no agreed meaning, and agents may not act on proposals without approval (AGENT_RULES.md §9.5).
**Files/areas:** [DECISIONS.md](DECISIONS.md) (G-series)
**Steps:** the user answers each question, and an agent records each answer as a G-entry.
1. Word Chain (`word_jury`): a dictionary check, or the honour system with the jury?
2. What do `socialSkillsSeconds` and `multiAnswerSeconds` time? (Proposal: Social Skills prompts, and seconds per required answer.)
3. When `enableForfeitRandomizer` is off, what happens? (Proposal: forfeits are dealt in list order and reroll is hidden.)
4. What does `strictSafePlayMode` change? (Proposal: a stricter filter tier in P3.07.)
5. The strike-threshold maximum, if P1.04 left it at the default of 5.
**Acceptance:** each question has an Accepted G-entry in DECISIONS.md.
**Depends on:** none (ask early)
**Size:** S
**Needs user?** yes (decisions)

### P2.25 — Word Chain validation as decided
**Why:** to implement the P2.24 decision for `word_jury`.
**Files/areas:** `src/server/engine/roomEngine.ts` (`CLAIM_SPOKEN`, `JURY_VERDICT`, `word_jury` deal), `src/lib/stemDictionary.ts`, `src/client/LinkedPartyViews.tsx`
**Steps:**
- **Dictionary:** use a word list whose licence allows bundling, kept server-only. `CLAIM_SPOKEN` checks the stem prefix and the dictionary, then rejects or auto-accepts. The jury keeps a veto.
- **Honour system:** keep jury voting, and change the copy and helper text so they do not promise validation.
**Acceptance:** tests for the chosen rule pass, and the UI copy matches the rule.
**Depends on:** P2.24, P2.13
**Size:** M
**Needs user?** no

### P2.26 — End-to-end browser test of the player flows
**Why:** the user asked for the game to work end to end and be tested in real browsers (2026-12-05). Phase 1 runtime behaviour was never checked outside Figma Make, so the linked modes may hide real bugs, and nothing repeatable proves host, join and a round still work after a change. This takes P3.08 step 1 (the local Playwright test) early; P3.08 keeps the CI workflow on previews and the Vercel rollout.
**Files/areas:** new `e2e/`, new `playwright.config.ts`, `package.json` (`@playwright/test`, `test:e2e`), `vitest.config.ts` (exclude `e2e/**`), and whatever the flows show is broken: `src/client/PlayerDeviceFrame.tsx`, `src/client/LinkedPartyViews.tsx`, `src/client/TvStageView.tsx`, `src/server/engine/roomEngine.ts`, `src/server/rooms/roomService.ts`, `src/app/api/rooms/**`
**Steps:**
1. Play the real flows in a phone-sized viewport, one isolated browser context per player, against `next dev` on the Neon `dev` branch:
   - host on `/play`, two or three players join through `/join/<code>`;
   - start a match and play every linked mode through one round to its outcome;
   - attach a TV at `/tv/<code>`; refresh mid-game; leave a room; the host removes a player;
   - `/?room=<code>` redirects; Pass & Play Word Chain to a victory; the Classic Prompt deck with no content.
2. Fix what is broken at its root, with unit tests for engine and service changes.
3. Fix small copy and flow problems a first-time player would hit. Anything bigger becomes a new task.
4. Add `@playwright/test` (exact version) with `playwright.config.ts` on the installed Google Chrome (`channel: 'chrome'`, no browser download), specs in `e2e/`, a `test:e2e` script and the base URL from `E2E_BASE_URL` (default `http://localhost:3000`). Vitest skips `e2e/**`.
**Acceptance:**
- The suite covers: one context hosts and two join through `/join/<code>`; the host starts a match and one round of a linked mode reaches its outcome on every phone; a refresh keeps the seat; the TV attaches; `/?room=` redirects; one Pass & Play flow.
- `pnpm test:e2e` passes 3 runs in a row against a running dev server (summary lines in the Session log).
- `pnpm typecheck` and `pnpm test` pass, and `pnpm test` runs no e2e spec.
- Each bug found is fixed with a test, or listed as a new task.
**Depends on:** P2.17
**Size:** M
**Needs user?** no

### P2.27 — Leaving a room really leaves it
**Why:** found in P2.26. "Leave room" only forgets the seat on the phone. The seat stays in the room (shown AFK after 12 s) until the host removes it, it still counts for the strike rounds and the host-failover pick, and a guest has no leave button once a match starts. If the host leaves, nobody can manage the room until failover (G-021).
**Files/areas:** `src/shared/game/actionRules.ts`, `src/server/engine/roomEngine.ts` (a `LEAVE_ROOM` action next to `REMOVE_PLAYER`), `src/client/PlayerDeviceFrame.tsx` (`leavePartyRoom`), `src/client/LinkedPartyViews.tsx`
**Steps:**
1. Add `LEAVE_ROOM` for any seat: remove the seat the way `REMOVE_PLAYER` does (G-024 covers a key seat mid-round), and hand the host role to the longest-seated human when the host leaves.
2. The phone sends it before forgetting the seat; a failed send still forgets the seat locally.
3. Offer "Leave room" during a match too, behind a confirm `<dialog>`.
**Acceptance:** engine tests for a guest leaving, the host leaving (handover) and the last human leaving; the e2e suite gains a leave step.
**Depends on:** P2.26
**Size:** M
**Needs user?** no

### P2.28 — Decide the Fake Olodo vote edge cases
**Why:** found in P2.26, and G-005 (Accepted) is what the code does. When the group frames an innocent player, "every player who voted for that innocent" takes a strike, so the impostor who joined the framing is struck too, although fooling the group is the impostor's goal. Vote ties go to "the first target counted", but the room is stored as JSONB, which reorders the vote keys, so in practice ties go to the lowest player ID.
**Files/areas:** [DECISIONS.md](DECISIONS.md) G-005; `src/server/engine/roomEngine.ts` (`resolveFakeOlodoVotes`)
**Steps:** the user decides (1) whether the impostor is spared when an innocent is framed and (2) how ties break (for example a random pick, or a revote); an agent records a new G-entry and implements it with tests.
**Acceptance:** a G-entry supersedes the relevant G-005 rows, and engine tests cover both cases.
**Depends on:** none
**Size:** S
**Needs user?** yes (game rule)

### P2.29 — Host failover after a server stall
**Why:** found in P2.26. G-021 (Proposed) moves the host role after 20 s without a host heartbeat. When the server itself stalls for over 20 s (seen on the dev machine; on Vercel a cold start or a slow database could do it), every seat looks gone, and the host role goes to whichever phone's poll is answered first. The host can lose the role without having left.
**Files/areas:** `src/server/engine/roomEngine.ts` (host failover in `evaluateRoomTimeouts`), [DECISIONS.md](DECISIONS.md) G-021
**Steps:** propose a rule that only fails over when the host lags the other seats (for example: the host is unseen for 20 s while another human was seen in the last 10 s *before* this request), get the user's answer on G-021, then implement it with tests.
**Acceptance:** an engine test where all seats are stale keeps the host; the existing failover tests still pass.
**Depends on:** G-021 accepted or replaced
**Size:** S
**Needs user?** yes (G-021 is Proposed)

### P2.30 — Time a room request from when it arrives
**Why:** found in P2.26. `roomContext()` (`src/app/api/rooms/roomContext.ts`) reads `Date.now()` after loading Payload and the catalog. On a cold start or a slow server, a tap that arrived in time is judged late, and the phase timers count from the late time.
**Files/areas:** `src/app/api/rooms/roomContext.ts`, the room route handlers
**Steps:** take `now` first, before any await; keep one `now` per request.
**Acceptance:** a route test with a slow catalog load shows the action judged at its arrival time.
**Depends on:** none
**Size:** S
**Needs user?** no

### P2.31 — End-to-end coverage of every linked mode
**Why:** the P2.26 suite plays one mode, Deck + Jury, because its outcome does not depend on beating a timer, and the dev machine stalls for 10–60 s. Fake Olodo, Bomb Link, Hivemind, Fib & Flame, Crossfire and Word Chain + Jury, the eliminated-player screens and the Fake Olodo speaking order were checked by hand once in P2.26, with no automated test.
**Files/areas:** `e2e/`
**Steps:** once the suite runs on a fast machine (P3.08's CI on previews), add one round per mode, with assertions that hold whichever path the timers take, plus a match where a player is eliminated.
**Acceptance:** each linked mode has a spec that passes 3 runs in a row on CI.
**Depends on:** P3.08
**Size:** M
**Needs user?** no

---

## Phase 3 — Harden, then launch publicly on the web

**Goal:** the production web app can take public traffic safely. It is rate-limited, monitored and backed up, its legal pages are live, and it is tested under load.

**Exit gate:**
- Firewall and per-seat rate limits return 429 as configured.
- BotID is on for room create and join.
- The CSP is enforced, with no unexplained violations in Sentry for 7 days.
- Sentry receives browser and server errors with personal data off.
- `/api/health` is watched by an uptime monitor.
- A restore drill has been done and timed.
- The 100-room load test meets p95 tap-to-update under 1.5 s, at a cost within the ARCHITECTURE estimate.
- `/privacy` and `/terms` are live.
- The launch is announced on the production domain.

**Rough size:** ~12–18 developer-days, plus legal review and user time.

### P3.01 — Decide the launch scope: markets, languages, bots
**Why:** rate limits (CGNAT), the profanity lists, legal text and the public feature set all depend on these answers.
**Files/areas:** [DECISIONS.md](DECISIONS.md)
**Steps:** the user answers each question, and an agent records each answer:
1. Which countries are targeted at launch?
2. Which languages are needed at launch, and is the UI English-only for now?
3. Are demo bots a public launch feature, or only in `/studio/lab`?
**Acceptance:** an Accepted entry exists for each question.
**Depends on:** none (ask early)
**Size:** S
**Needs user?** yes (decisions)

### P3.02 — Create the launch-operations accounts
**Why:** monitoring and backups need Sentry, an uptime monitor and a place outside Neon for the nightly dump.
**Files/areas:** [ACCOUNTS.md](ACCOUNTS.md)
**Steps:**
1. The user creates the Sentry project and the uptime monitor (see ACCOUNTS.md "Sentry" and "Uptime monitor").
2. Choose where the nightly `pg_dump` lives. ACCOUNTS.md lists no backup store yet. The default needs no new account: encrypted GitHub Actions artifacts with 30-day retention in this private repo. If the user prefers a storage bucket, add it to ACCOUNTS.md.
3. The DSN, the dump encryption key and any bucket credentials go into the Vercel and GitHub secret stores.
**Acceptance:** ACCOUNTS.md marks them as created, and `vercel env ls` shows the new names.
**Depends on:** P2.07
**Size:** S
**Needs user?** yes (accounts)

### P3.03 — Abuse protection: rate limits, BotID, bots per P3.01
**Why:** room codes are guessable at scale, and phones must not be able to flood actions.
**Files/areas:** Vercel Firewall rules, `src/server/rooms/roomService.ts`, `room_presence` (a token bucket per seat), `src/app/api/v1/rooms/route.ts`, `.../seats/route.ts`
**Steps:**
1. Firewall rules (see ARCHITECTURE "Security"):
   - room create and join: 20 a minute per IP;
   - actions: 240 a minute per IP;
   - admin login: 5 a minute per IP.

   Record them in DECISIONS.md.
2. In code:
   - actions: 3 a second per seat, burst 8;
   - joins: at most 10 failed codes per 10 minutes per hashed IP.

   Both return 429 `RATE_LIMITED` with `Retry-After`. Nigerian carriers put many users behind one IP (CGNAT), so limits key on the token where possible, and the IP limits stay generous.
3. Turn on BotID basic checks for room create and join.
4. Apply the P3.01 bots decision: if bots are not public, `ADD_DEMO_BOT` is allowed only in `/studio/lab` rooms.
**Acceptance:**
- A test script sends 10 actions a second from one seat: the 9th and later get 429.
- A 21st create within one minute is refused by the Firewall (record the log line).
- BotID shows up as on in the Vercel dashboard.
**Depends on:** P2.14, P3.01
**Size:** M
**Needs user?** no

### P3.04 — Content Security Policy and security headers
**Why:** to block injected scripts, framing and data exfiltration.
**Files/areas:** `next.config.ts` (`headers()`)
**Steps:**
1. Add a static CSP, report-only at first:
   - `default-src 'self'`;
   - `connect-src` limited to our origin, Sentry ingest and Blob;
   - `img-src` limited to our origin, Blob and `data:`;
   - `frame-ancestors 'none'` and `object-src 'none'`.

   Send reports to Sentry.
2. Give `/admin` its own policy.
3. Add `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and a `Permissions-Policy` with `camera=()` and `microphone=()`.
4. After 7 days with no unexplained reports, switch to enforcing.
**Acceptance:** `curl -I` on `/`, `/play` and `/admin` shows the headers. The Sentry CSP report count is reviewed in the Session log before enforcing.
**Depends on:** P2.04, P3.05
**Size:** S
**Needs user?** no

### P3.05 — Sentry, health check and alerts
**Why:** problems must be seen before players report them.
**Files/areas:** `@sentry/nextjs` config files, `src/payload.config.ts` (`@payloadcms/plugin-sentry`), new `src/app/api/health/route.ts`
**Steps:**
1. Set up Sentry for browser and server with `sendDefaultPii: false`, a sample rate, and the release set to the commit SHA.
2. Use Vercel Observability, with `metric()` for rooms created, actions a second and poll latency.
3. `/api/health` runs `select 1` and returns 200, or 503 when the database is down. The uptime monitor checks it every minute.
4. Alerts: the Sentry error rate, uptime failures, and a Vercel spend notification.
**Acceptance:** a test error appears in Sentry. Stopping the local database makes `/api/health` return 503. Each alert has fired at least once in a test.
**Depends on:** P3.02
**Size:** M
**Needs user?** no

### P3.06 — Scheduled cleanup, backups and a restore drill
**Why:** expired rooms must be deleted, and the content must survive a bad migration or a provider failure.
**Files/areas:** `vercel.ts` (Schedules), new `src/app/api/cron/cleanup-rooms/route.ts`, new `.github/workflows/backup.yml`, `src/server/rooms/roomService.ts` (remove the create-time sweep)
**Steps:**
1. An hourly Schedule calls the cleanup route, protected by `CRON_SECRET`. It deletes `live_rooms` rows that expired more than a day ago, and their presence rows.
2. A nightly GitHub Actions `pg_dump` is encrypted, stored where P3.02 chose (outside Neon), and kept for 30 days.
3. Before each production migration, take a Neon branch snapshot.
4. Do a restore drill: restore last night's dump into a new Neon branch, point a preview at it, check the counts, and record the time taken in ARCHITECTURE "Monitoring and backups".
**Acceptance:** the cleanup route returns 401 without the secret and deletes the right rows in a test. A backup object exists for 3 nights in a row. The drill result is recorded.
**Depends on:** P2.10, P3.02
**Size:** M
**Needs user?** no

### P3.07 — A real profanity filter
**Why:** `BLOCKED_TERMS` (`roomEngine.ts:26`) has 5 words. Player text appears on other phones and the TV.
**Files/areas:** new `src/server/engine/safety/`, `sanitizeSafeText` callers, the Pass & Play name entry
**Steps:**
1. Build maintained word lists for the P3.01 languages. Matching must survive case, spacing, repeated letters and common character swaps.
2. Apply it to names, clues, bluffs, answers, claims and heckles.
3. Give `strictSafePlayMode` the tier decided in P2.24.
4. Keep the lists server-side, except for a small client list for Pass & Play.
**Acceptance:** fixture tests cover each language, and false positives on common words are checked (for example "Scunthorpe").
**Depends on:** P3.01, P2.24
**Size:** M
**Needs user?** no

### P3.08 — Playwright smoke test on every preview, gated rollout
**Why:** to catch a broken host, join or action flow before it reaches players.
**Files/areas:** new `e2e/smoke.spec.ts`, new `.github/workflows/e2e.yml`, Vercel Rolling Release settings
**Steps:**
1. Playwright: one context hosts, a second joins, the host starts, one action is applied, and the TV attaches with a viewer token.
2. It runs on GitHub `deployment_status` against the preview URL, using the Vercel protection-bypass secret.
3. Production uses Rolling Release at 10% → 50% → 100%, gated on the Sentry error rate.
**Acceptance:** a pull request shows the e2e check green. A deliberately broken join fails it.
**Depends on:** P2.17, P3.05
**Size:** M
**Needs user?** no

### P3.09 — 100-room load test and a cost check
**Why:** the transport and cost model are estimates from list prices.
**Files/areas:** new `load/rooms.js` (k6) or an equivalent, a load-test preview with its own Neon branch
**Steps:**
1. Simulate 100 rooms, each with 6 seats and 1 TV, polling as `useRoom` does and acting about once every 5 s per seat, for 30 minutes.
2. Measure:
   - p95 tap-to-update;
   - the 304 ratio;
   - function CPU per poll;
   - database CPU and connections.
3. Update the ARCHITECTURE transport and cost tables, and fix hotspots.
**Acceptance:** p95 tap-to-update is under 1.5 s and there are no 5xx errors other than retryable 503s. The results are in the Session log and ARCHITECTURE.
**Depends on:** P2.15, P3.05
**Size:** M
**Needs user?** yes (approve the load-test spend)

### P3.10 — Host failover on real Nigerian mobile networks
**Why:** the failover timings (a 20 s host timeout, candidates seen within 10 s) are untested on real carriers.
**Files/areas:** none (field test); thresholds in `src/server/engine/roomEngine.ts`
**Steps:**
1. With 3 or more phones on different carriers, play 30 minutes:
   - the host locks the screen for 25 s;
   - the host switches apps for 10 s;
   - the host walks out of Wi-Fi range.
2. Record false and missed promotions, and tune the thresholds if needed (record the change in DECISIONS.md).
**Acceptance:** there are no false promotions in normal play, and every promotion happens within 30 s of the host going silent.
**Depends on:** P2.16
**Size:** S
**Needs user?** yes (real phones and carriers)

### P3.11 — Privacy policy, terms and analytics
**Why:** a public launch, and later the app stores, need them.
**Files/areas:** new `src/app/(frontend)/privacy/page.tsx`, `terms/page.tsx` (static), footer links
**Steps:**
1. Inventory the data: nicknames, hashed IPs for rate limits, Sentry with no personal data, no accounts, and the seat token kept on the device.
2. Decide on analytics: Vercel Web Analytics, or none. Show a consent banner only if the choice needs one.
3. Write the age guidance and the safety rules (including "Never pressure anyone to drink"), and a contact address.
4. The user approves the text, and should consider a legal review.
**Acceptance:** `/privacy` and `/terms` are static, linked from every page footer, and approved by the user (quoted in the Session log).
**Depends on:** P3.01
**Size:** S
**Needs user?** yes (approval)

### P3.12 — Re-check Payload 4 stable before launch
**Why:** the app is pinned to `4.0.0-beta.11`. A stable release, or a security fix, may be out by launch (D-008).
**Files/areas:** `package.json`, `pnpm-lock.yaml`
**Steps:**
1. Check npm for `payload` 4.x stable and the beta changelog.
2. If upgrading: move `payload` and every `@payloadcms/*` together on one branch, then run full CI, the e2e test and a migration on a preview branch.
3. Ask the user to approve the upgrade or the stay, and update D-008.
**Acceptance:** D-008 records the choice with its date. If upgraded, CI and e2e are green.
**Depends on:** P3.08
**Size:** S
**Needs user?** yes (approval)

### P3.13 — Public web launch
**Why:** this is the phase 3 goal.
**Files/areas:** production project, domain, [CHECKLIST.md](CHECKLIST.md)
**Steps:**
1. Walk the phase 3 exit gate and tick each line in the Session log.
2. Do a final P1.21-style smoke test on production.
3. Tag `v1.0.0`.
4. Go to 100% rollout, and the user announces.
5. Watch Sentry, uptime and spend daily for 7 days, and log the issues found as new tasks.
**Acceptance:** every exit-gate line is checked, `v1.0.0` is tagged (pushing it needs the user's OK), and the 7-day watch is logged.
**Depends on:** P3.03–P3.12
**Size:** S
**Needs user?** yes (go decision, announcement)

### P3.14 — A database role that cannot drop the audit trigger
**Why:** the trigger from P2.09 makes `audit_logs` append-only, but the app connects as the table owner, which can still disable or drop the trigger (the `shortcut:` comment in the migration).
**Files/areas:** `src/migrations/20261205_073700_roles_audit.ts`, Neon roles, Vercel env vars, [ACCOUNTS.md](ACCOUNTS.md)
**Steps:**
1. Create a Neon role that owns the tables and runs migrations, and a second role for the running app with only `SELECT`, `INSERT`, `UPDATE` and `DELETE` on the tables (no ownership, no DDL).
2. Point `DATABASE_URL` at the app role and keep the owner role for `payload migrate` in the build.
3. Remove the `shortcut:` comment.
**Acceptance:** connected as the app role, `ALTER TABLE audit_logs DISABLE TRIGGER ALL` fails, and the app still runs.
**Depends on:** P2.07, P2.09
**Size:** S
**Needs user?** no

---

## Phase 4 — Android and iOS apps

**Goal:** store apps for Android and iOS, built after the web app (D-006). Each is a Capacitor 8 shell around a bundled build of the same player screens, calling the same `/api/v1`, with enough native features to pass review. The phase ends with closed testing and store release.

**Exit gate:**
- iOS builds reach TestFlight, and Android builds reach Play internal testing, from CI.
- Testers install both.
- Pass & Play works in airplane mode.
- Scanning a room QR code with the iPhone camera opens the app.
- An app below the minimum version shows the update screen (426).
- Closed testing meets each store's requirements.
- Both apps are approved and released.

**Rough size:** ~20–30 developer-days, plus store review time (days to weeks).

### P4.01 — Decide the business model
**Why:** paid packs would need App Store and Play billing, plus server-side entitlement checks, which changes the scope of the API and the stores.
**Files/areas:** [DECISIONS.md](DECISIONS.md)
**Steps:** the user chooses: free, paid app, in-app purchase packs, or ads. An agent records the choice. If there are purchases, add the billing tasks to phase 4.
**Acceptance:** an Accepted entry exists, and follow-up tasks exist if needed.
**Depends on:** none (ask early)
**Size:** S
**Needs user?** yes (decision)

### P4.02 — Developer accounts and app identity
**Why:** nothing can be signed or uploaded without them.
**Files/areas:** [ACCOUNTS.md](ACCOUNTS.md)
**Steps:**
1. The user enrols in the Apple Developer Program and creates a Google Play Console account. An organisation account may need a D-U-N-S number.
2. Choose the bundle ID and application ID (for example `com.<org>.olodo`), the app name and the support email.
3. Check Google Play's current rule for new personal accounts. At last check it required a closed test with at least 12 testers for 14 days before production access.
**Acceptance:** ACCOUNTS.md lists both accounts and the chosen IDs.
**Depends on:** P4.01
**Size:** S
**Needs user?** yes (accounts and fees)

### P4.03 — Vite build of the player screens in `mobile/`
**Why:** Next.js static export cannot build this app, and loading the hosted site inside the app is rejected (D-015).
**Files/areas:** new `mobile/index.html`, `mobile/vite.config.ts`, `mobile/tsconfig.json`, `mobile/src/main.tsx`, `mobile/src/router.tsx`, root `package.json` scripts (`mobile:dev`, `mobile:build`)
**Steps:**
1. A small Vite single-page app mounts the `src/client/` screens.
2. `mobile/tsconfig.json` sees only `src/shared`, `src/client` and `mobile/src`.
3. A client router covers `/play`, `/join/:code`, `/room/:code` and `/tv/:code`.
4. The API base and web origin come from build-time config (`API_BASE`, `PUBLIC_WEB_ORIGIN`), never from `window.location`.
**Acceptance:** `pnpm mobile:build` produces `mobile/dist`. Served locally, it plays Pass & Play and joins a room on a preview API. The boundary test still passes.
**Depends on:** P2.12, P2.16, P2.17
**Size:** M
**Needs user?** no

### P4.04 — API ready for the apps
**Why:** store builds freeze their code, so the server must accept the app's origin and turn away clients that are too old (D-012).
**Files/areas:** `src/app/api/v1/**`, `src/globals/GameMechanics.ts` (minimum version per platform, from P2.14), `src/client/` (update screen)
**Steps:**
1. Add CORS for `capacitor://localhost` and `https://localhost`, with preflight `OPTIONS` handling. The web origin stays same-origin.
2. Compare `X-Olodo-Client` (`ios/1.3.0+45`) with the minimum version for its platform. Too old gets 426 `UPGRADE_REQUIRED`, and the client shows an update screen with a store link.
**Acceptance:** contract tests: a preflight from `capacitor://localhost` passes and one from another origin fails; an old version gets 426. The update screen renders.
**Depends on:** P2.14
**Size:** S
**Needs user?** no

### P4.05 — Capacitor 8 shells for iOS and Android
**Why:** these are the native containers for the bundled screens (D-015).
**Files/areas:** new `mobile/capacitor.config.ts`, `mobile/ios/`, `mobile/android/`, app icons and splash screens (PNG, through Git LFS by `.gitattributes`)
**Steps:**
1. Add `@capacitor/core`, `@capacitor/ios` and `@capacitor/android` 8.x at exact versions. Run `cap add ios` and `cap add android`, with `webDir: 'dist'` and the IDs from P4.02.
2. Android: minSdk 24, targetSdk 36. iOS: deployment target 15. Builds need Xcode 26 or newer, on a Mac or a macOS CI runner.
3. Generate the icons and splash screens.
4. Make sure the CI checkout and the clone used for builds have LFS enabled.
**Acceptance:** debug builds run on an Android emulator and an iOS simulator, play Pass & Play, and join a production room.
**Depends on:** P4.02, P4.03, P4.04
**Size:** M
**Needs user?** no (a Mac is needed for iOS: ask the user if none is available)

### P4.06 — Native platform layer and in-app QR scanner
**Why:** native haptics, keep-awake, share, saved seats and scanning are the case against App Store guideline 4.2, and they fix real web gaps (iOS has no vibration).
**Files/areas:** new `src/client/platform/capacitor.ts`, `mobile/src/main.tsx`
**Steps:**
1. Implement the platform interface from P2.16:
   - `@capacitor/haptics`;
   - `@capacitor-community/keep-awake`;
   - `@capacitor/share`;
   - `@capacitor/preferences` for the seat token;
   - `@capacitor/network`;
   - `@capacitor/status-bar` and `@capacitor/splash-screen`;
   - `@capacitor/app` for resume (refresh the room) and the Android back button;
   - `@capacitor/barcode-scanner` for room QR codes.
2. Inject it in `mobile/src/main.tsx`. The web build keeps its browser implementation.
3. Use the versions listed in ARCHITECTURE "Native features", checked again on npm.
**Acceptance:** on a real device, it vibrates on a strike, the screen stays on during a game, sharing opens the native sheet, a scan joins a room, and the app resumes into the same seat.
**Depends on:** P4.05
**Size:** M
**Needs user?** no

### P4.07 — Universal links and Android app links
**Why:** a room QR code should open the app when it is installed, and the website when it is not.
**Files/areas:** new `src/app/.well-known/apple-app-site-association/route.ts`, `src/app/.well-known/assetlinks.json/route.ts` (static), iOS Associated Domains entitlement, Android intent filters (`autoVerify`)
**Steps:**
1. Serve both files for the production domain with the right content type. The `/join/*` paths open the app.
2. The app routes the deep link to the join screen.
3. Prove that scanning with the iOS camera opens the app (ARCHITECTURE "Things to prove").
**Acceptance:**
- With the app installed, scanning a QR code with the iPhone camera and the Android camera app opens the app at the join screen.
- Without it, the website's `/join/[code]` opens.
- Apple's and Google's validators pass.
**Depends on:** P4.05, P2.11
**Size:** M
**Needs user?** no

### P4.08 — Offline Pass & Play catalog
**Why:** Pass & Play must work with no network, which is part of the case against guideline 4.2.
**Files/areas:** new `src/app/api/v1/catalog/route.ts` (public subset, cached), `mobile/src/catalog.snapshot.json` (generated at build time), `src/client/` catalog loader
**Steps:**
1. `GET /api/v1/catalog` returns only the public subset (P1.01), with an ETag.
2. The mobile build bundles a snapshot.
3. When online, the app refreshes from the API and caches the result on the device. A failed refresh never blocks play.
**Acceptance:** in airplane mode, a fresh install plays a full Pass & Play game. Once online, a new published prompt appears after the app restarts.
**Depends on:** P4.06, P2.20
**Size:** S
**Needs user?** no

### P4.09 — Bot protection inside the apps
**Why:** BotID inside Capacitor is unproven. App Attest and Play Integrity may have to replace it for room create and join.
**Files/areas:** `src/app/api/v1/rooms/route.ts`, `.../seats/route.ts`, `src/client/platform/capacitor.ts`
**Steps:**
1. Test BotID from the app builds.
2. If it fails, add App Attest (iOS) and Play Integrity (Android) tokens on create and join, verified on the server, with the web path unchanged.
3. Record the result in DECISIONS.md.
**Acceptance:** app create and join pass the chosen check, and a plain `curl` with an app `X-Olodo-Client` header is refused.
**Depends on:** P4.05, P3.03
**Size:** L
**Needs user?** no

### P4.10 — Release pipeline to TestFlight and Play internal testing
**Why:** to make repeatable signed builds without a developer's machine.
**Files/areas:** new `.github/workflows/mobile.yml`, `mobile/ios/fastlane/`, `mobile/android/fastlane/`
**Steps:**
1. A macOS runner builds iOS and uploads it to TestFlight with fastlane. An Ubuntu runner builds the Android AAB and uploads it to Play internal testing.
2. The version follows `package.json`, and the build number is the CI run number.
3. The signing material goes in GitHub secrets, created by the user:
   - an App Store Connect API key;
   - the certificates and profiles;
   - the Android upload keystore;
   - a Play service account.
4. Use an LFS checkout.
**Acceptance:** a tag push or a manual run uploads both builds, and testers see them.
**Depends on:** P4.05
**Size:** M
**Needs user?** yes (signing keys and store API access)

### P4.11 — Store listings, age ratings and privacy labels
**Why:** both stores require them, and the alcohol safety rule affects the age-rating questionnaires.
**Files/areas:** App Store Connect, Play Console; screenshots from the app builds
**Steps:**
1. Write the descriptions and keywords, and take screenshots for each required device size.
2. Set the support and privacy-policy URLs (P3.11).
3. Answer the age-rating questionnaires. The only alcohol mention is "Never pressure anyone to drink" (`PlayerDeviceFrame.tsx`).
4. Fill in the App Privacy labels and the Play Data safety form, matching the P3.11 data inventory.
**Acceptance:** both listings are complete, with no blocking warnings.
**Depends on:** P3.11, P4.10
**Size:** S
**Needs user?** yes (store consoles, approval of text)

### P4.12 — Closed testing on TestFlight and Google Play
**Why:** to catch device problems before review, and to meet Play's closed-testing requirement for new accounts.
**Files/areas:** TestFlight external testing, Play closed testing track, [CHECKLIST.md](CHECKLIST.md) "Not in the plan yet"
**Steps:**
1. Recruit testers and pass TestFlight beta review.
2. Run Play closed testing with the required number of testers for the required days (P4.02 step 3).
3. Triage the feedback into new tasks.
**Acceptance:** both tracks have run for the required time, with no open crash-level issues, and the feedback is logged.
**Depends on:** P4.10, P4.11
**Size:** M (mostly waiting)
**Needs user?** yes (testers)

### P4.13 — Store submission and release
**Why:** this is the phase 4 goal.
**Files/areas:** App Store Connect, Play Console
**Steps:**
1. Submit both apps for review. The review notes list the native features from P4.06–P4.08 (the guideline 4.2 case).
2. Answer reviewer questions.
3. Release with iOS phased release and a Play staged rollout.
4. Tag `mobile-v1.0.0`.
**Acceptance:** both apps are live in their stores, and the minimum-version config for each platform is set to the released build.
**Depends on:** P4.12
**Size:** S (plus review time)
**Needs user?** yes (submission and release)

---

## Scale step — WebSockets when load demands it

**Goal:** replace polling with pushes behind the same `useRoom` hook once traffic justifies it (D-010).

**Trigger:** any one of these:
- sustained peaks above about 300 rooms;
- a polling bill over $300 a month;
- p95 tap-to-update above 1.5 s.

**Exit gate:**
- With WebSockets on, a 300-room load test shows p95 tap-to-update under 500 ms.
- Polling still works as the fallback.
- Compute cost drops as ARCHITECTURE estimates.
- Turning the flag off returns every client to polling.

**Rough size:** ~6–10 developer-days.

### S.01 — Watch the scale triggers
**Why:** to switch at the right moment, not too early and not too late.
**Files/areas:** Vercel Observability, Sentry, `metric()` calls from P3.05
**Steps:** add a dashboard and alerts for concurrent rooms (5-minute peak), monthly polling spend, and p95 tap-to-update. When one fires, start S.02.
**Acceptance:** each alert has fired once in a test.
**Depends on:** P3.05
**Size:** S
**Needs user?** no

### S.02 — Upstash Redis and WebSocket tickets
**Why:** sockets on several Vercel instances need pub/sub and a safe way to authenticate.
**Files/areas:** new `src/app/api/v1/rooms/[code]/live/route.ts`, new `src/app/api/v1/rooms/[code]/live-ticket/route.ts`, [ACCOUNTS.md](ACCOUNTS.md) (Upstash)
**Steps:**
1. The user adds Upstash Redis through the Vercel Marketplace.
2. `POST .../live-ticket`, authenticated with the bearer token, returns a one-time ticket valid for 30 s, stored in Redis.
3. `GET .../live?ticket=` upgrades to a WebSocket after consuming the ticket.
**Acceptance:** a ticket works once and expires. A connection without a valid ticket is refused.
**Depends on:** S.01
**Size:** M
**Needs user?** yes (Upstash account)

### S.03 — Push each seat its own view
**Why:** every seat must get its own filtered state, from any instance.
**Files/areas:** `src/server/rooms/roomService.ts` (publish after writes), the live route
**Steps:**
1. After each committed write, publish `room:<code>:v<version>`.
2. Each instance holding sockets for that room loads the state once and pushes each seat `project(state, seat)`.
3. Handle Vercel's limits: connections close after 800 s, so clients reconnect; at most 1,024 sockets per instance; after a release, old connections stay on the old deployment, so check `engineVersion` and tell stale clients to reconnect.
**Acceptance:** tests across two instances show both get the update. The secret-redaction tests pass on pushed views. A reconnect after 800 s works.
**Depends on:** S.02
**Size:** M
**Needs user?** no

### S.04 — WebSocket transport in `useRoom`, with polling fallback
**Why:** clients must switch with no change above the hook.
**Files/areas:** new `src/client/room/socketTransport.ts`, `src/client/room/useRoom.ts`, a feature flag in `game-mechanics` or an env var
**Steps:**
1. The socket transport implements the polling transport's interface. Actions stay HTTP POSTs.
2. On socket failure, fall back to polling and retry the socket with backoff.
3. A flag turns sockets on gradually.
**Acceptance:** the hook unit tests pass for both transports. The e2e smoke test passes with the flag on and off.
**Depends on:** S.03
**Size:** M
**Needs user?** no

### S.05 — Five-character room codes
**Why:** 32⁴ (about 1 million) codes become guessable above about 5,000 live rooms.
**Files/areas:** `generateRoomCode` (engine or service), the join input, QR codes
**Steps:**
1. Behind a setting, generate 5-character codes. Joins accept 4 or 5 characters.
2. Turn it on when live rooms pass about 5,000.
**Acceptance:** tests: both lengths join, and the generator honours the setting.
**Depends on:** S.01
**Size:** S
**Needs user?** no

---

## Deferred / out of scope

- **Player accounts, profiles, friends and history.** No public app login at launch. An auth-enabled `users` collection is added only when the user asks for it (AGENTS.md "Auth Modeling").
- **Paid packs and in-app purchases,** until P4.01 decides.
- **UI languages other than English,** until P3.01 decides.
- **Google or GitHub sign-in for admins.** Payload email and password come first (ARCHITECTURE "Admin and the Ops Studio").
- **A pnpm workspace or monorepo split.** The repo stays one package with folder boundaries (D-013).
- **Rejected alternatives:**
  - Cloudflare Durable Objects, Ably and Pusher, for realtime;
  - React Native or Expo, for mobile (a full UI rewrite);
  - Capacitor `server.url`, a hosted-site wrapper.
- **Secure device storage for seat tokens,** until there are accounts. Room tokens are short-lived.
- **Payload's undocumented `updateOne({ options: { atomic: true } })` path.** Do not depend on it.
- **A site-wide offline service worker.** At most `/play`, in P2.18.
- **Spectator or audience mode** beyond the 2 TV viewers per room.
- **The GraphQL API.** It is removed in P2.02 and P2.04, and no app code uses it.
