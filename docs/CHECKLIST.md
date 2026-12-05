# Olodo Uprising — Checklist

> What is done and what is missing, using the task IDs in [PLAN.md](PLAN.md). The rules for claiming, updating and handing off are in [AGENT_RULES.md](AGENT_RULES.md) §2, §3, §11 and §12.
> Other docs: [ARCHITECTURE.md](ARCHITECTURE.md), [DECISIONS.md](DECISIONS.md), [ACCOUNTS.md](ACCOUNTS.md).

## Legend

- `- [x]` done, and every acceptance line in PLAN.md is verified, with the evidence in the Session log.
- `- [ ]` not done.
- ` — IN PROGRESS (<agent>, YYYY-MM-DD)` is appended when a task is claimed, for example ` — IN PROGRESS (Claude Code (Opus 5.5), 2026-11-27)`.
- ` — BLOCKED: <reason>` is appended when a task cannot go on, for example ` — BLOCKED: needs the Figma preview check in P1.21`.
- `· needs user` repeats PLAN.md's **Needs user: yes**. Agents skip these tasks; the user acts, or tells an agent to.
- Change only the mark and the suffix. Never edit a task's ID or title here; PLAN.md owns them.

## Current status

- **Last updated:** 2026-12-05, by: Claude Code (Sonnet 5.5)
- **Current phase:** Phase 2 (D-007 accepted 2026-12-05). P2.02, P2.04, P2.05, P2.08, P2.10, P2.12 and P2.26 are done, P2.03 is verified on a Neon `dev` branch, and P2.09 is built and verified except the Resend email, all on branch `phase2-hosting-move`; `main` stays deployable on Figma Make until the content export (P0.07) is done and the user approves the merge (D-040). 12 phase 1 tasks still wait on the Figma preview (P1.21).
- **Last completed task:** P2.26 (end-to-end browser test of the player flows: fixes, and `pnpm test:e2e`), 2026-12-05, on branch `phase2-hosting-move`. P2.17 (real routes) and P2.18 (full-screen layout, install) are built and verified except the phone checks.
- **Next task(s):**
  - For agents: P2.19 (accessibility) on branch `phase2-hosting-move`, then P2.13–P2.16, P2.27 (leaving a room) and P2.30 (request time). The user asked for the player screens first (D-048). Run `pnpm test:e2e` against a running dev server after changes to the player flows (README "Local development"). P2.09 waits only on the Resend test below; P2.06 waits on P0.07; P2.11 needs the user. Nothing left in phase 1 needs no user input.
  - For the user: P0.07 first, then say how code reaches the Figma Make file (P1.21 needs it).
- **Waiting on the user:**
  1. **P0.07: export the content out of Figma's database. Urgent: it is the only copy, with no backup.** Done from inside Figma Make by the account owner. The repo is now public: keep the export in the git-ignored `seed/` folder plus a backup outside the repo, and do not commit it.
     - P0.09: decide where the secret answers live (a private repo, outside git with an encrypted backup, or secret fields kept apart).
  2. P2.09's last check: create the Resend account (ACCOUNTS.md "Resend") and put `RESEND_API_KEY` and `EMAIL_FROM` in the git-ignored `.env.local`; an agent then sends a test reset email. Also review D-045, D-046, D-047, D-049, D-050 and D-051 (role, live-room, folder-boundary, route, layout, and room-sync and e2e details beyond the plan).
  3. Review the phase 1 decisions marked Proposed (D-031–D-036, G-021, G-022) and accept or change them; G-003 (strike limit 1–5) and P1.27 (stem statistics) need a choice. P2.28 (Fake Olodo: is the impostor struck for framing an innocent, and how ties break) and P2.29 (host failover when the server stalls, part of G-021) need answers too.
  4. Say how code moves from this repo into the Figma Make file. P1.21 needs it, and no doc records it yet.
  5. P1.19: test what a view-only Figma collaborator can do in `/admin`. This can be done now.
  6. Decisions that are better answered early:
     - P2.24: open game rules, such as Word Chain dictionary versus honour system, and the meaning of the unused timers;
     - P3.01: markets, languages, and whether bots are a launch feature;
     - P4.01: business model.
  7. Later: P1.13 (parallel-write proof on the Figma preview), P1.20 (confirm the schema range change), P1.21 (publish plus a 3-phone test).
  8. Now: a phone check (P2.17, P2.18). Open the dev server by its LAN address on a laptop, host a room, scan its QR code with an iPhone and an Android phone (P2.17), and look for bezel, sideways scroll or the notch (P2.18).
- **Known risks:**
  - Until P0.07 is done, Figma's beta database holds the only copy of the content, with no backup.
  - Whether Figma's conditional `updateOne` is atomic is unproven (P1.13). If it is not, concurrent writes can still be lost on `main` until the D-040 merge; on `phase2-hosting-move`, rooms are in Postgres `live_rooms` with an atomic compare-and-set (P2.10).
  - On `main`, nothing runs end to end outside Figma Make before the hosting move, so phase 1 runtime bugs surface late (P1.21). On `phase2-hosting-move`, `pnpm test:e2e` plays host, join, a TV, a Deck + Jury round and Pass & Play in Chrome (P2.26); the other linked modes were checked by hand once (P2.31).
  - This machine has 2 cores and often under 1 GB of free memory. The dev server is mostly paged out and stalls for 10–60 s under 4 browser pages, so round timers and host failover misbehave locally in ways production should not (P2.29).
  - Deploying phase 1 breaks seats in rooms live at that moment (old plaintext secrets never match the new hashes, and rooms without `lastActionAt` expire). Publish between games (D-032, D-034).
  - Phase 1 route handlers were only typechecked and run through Vitest with Payload mocked; the first real run is the Figma preview (P1.21).
  - Payload 4 is in beta: `4.0.0-beta.11` is pinned and beta.12 exists. `payload` and every `@payloadcms/*` package must move together (D-008).
  - The repo is public since 2026-12-05 (D-044). The content export (P0.07) holds secret answers and must never be committed; `/seed/` is git-ignored until P0.09 decides where it lives.
  - `.gitattributes` sends images, fonts and archives through Git LFS. No LFS files are tracked yet; the install icons are drawn at build time (P2.18, D-050), but store artwork will be (P4.05), so Vercel and GitHub Actions need LFS turned on then.
  - Audit entries are permanent on every database (a trigger blocks UPDATE, DELETE and TRUNCATE, P2.09), but the app's database role owns the table and could drop the trigger until P3.14.
  - Apple guideline 4.2 ("website wrapper") could lead to rejection in phase 4. Nigerian carriers put many users behind one IP (CGNAT), which makes IP-based rate limits risky (P3.03).
- **How to verify the repo is healthy:**
  - Run `pnpm typecheck` and `pnpm test`. This machine's global Node is 22, so run them through Volta:
    - `volta run --node 24.22.3 npx -y pnpm@10.34.3 typecheck`
    - `volta run --node 24.22.3 npx -y pnpm@10.34.3 test`
  - Expected on 2026-12-05 on branch `phase2-hosting-move` after P2.26: `Test Files  11 passed (11)`, `Tests  132 passed (132)`, no expected fails. Without `DATABASE_URL` the Postgres half of the `RoomRepo` contract tests is skipped.
  - To run the contract tests against the Neon `dev` branch: `volta run --node 24.22.3 node --env-file=.env.local node_modules/vitest/vitest.mjs run src/server/rooms/roomStore.test.ts`. Expected: `Tests  13 passed (13)`. Never point it at Neon `main`.
  - Agent worktrees under `.claude/worktrees/` are excluded from Vitest and tsc (`vitest.config.ts`, `tsconfig.json`).
  - End to end (P2.26), with a dev server running on the Neon `dev` branch: `E2E_BASE_URL=http://localhost:3001 volta run --node 24.22.3 npx -y pnpm@10.34.3 test:e2e` (default URL http://localhost:3000). Expected: `4 passed`, about a minute. Vitest skips `e2e/`.
  - CI (`.github/workflows/ci.yml`) runs the same two checks on every push. On branch `phase2-hosting-move` it also migrates a throwaway Postgres 18 before the tests (so the contract tests run on it, P2.10), fails on schema changes without a migration, and builds (P2.08).
  - On branch `phase2-hosting-move`, `pnpm dev` and `pnpm build` run against the Neon `dev` branch (README "Local development"), never Neon `main` (AGENT_RULES.md §6.6). On `main` they still run only inside Figma Make.

## Session log

Newest first. Use the template in AGENT_RULES.md §3.

### 2026-12-05 — Claude Code (Sonnet 5.5) — P2.26
- **Changed:**
  - Played every player flow in Chrome at 390×844, one browser context per phone, against `next dev` on port 3001 (Neon `dev` branch). Results:
    - pass: host on `/play`; join through `/join/<code>`; refresh and Back keep the seat; Fake Olodo (clues, vote, Last Stand, reveal, forfeit, next round); Bomb Link (fuse, forfeit); Hivemind (reveal, strike); Fib & Flame (vote, reveal, strike); Crossfire (clear, misfire); Word Chain + Jury (valid, strike); Deck + Jury to a victory; switching game from the victory screen (Rematch was not tried); the host removes a player (the guest's phone drops to the join form); `/?room=<code>` lands on the join form with the code filled in; Pass & Play Word Chain to a winner;
    - fixed: the items below;
    - still open: "Leave room" only forgets the seat on the phone (P2.27).
  - Bugs fixed (commits below):
    - The TV minted two viewer tokens from overlapping polls and took both TV slots: one shared mint (`src/client/TvStageView.tsx` `obtainViewerToken`).
    - Phones and TVs fired a poll every second while the last was still out, so polls piled up on a slow server: one in flight, dropped after 10 s (`fetchWithTimeout`, `src/client/roomSync.ts`; `PlayerDeviceFrame.tsx` `fetchLatestRoom`).
    - A late poll overwrote newer state, so the forfeit screen came back after FORFEIT DONE: `newerRoom()` keeps the newer version.
    - A poll that answered after the player left could act on the old seat: ignored now.
    - Fake Olodo showed every phone a clue box, but the engine takes clues in speaker order: only the speaker gets it (`LinkedPartyViews.tsx` `FakeOlodoView`).
    - Eliminated players saw vote, answer, bluff and jury buttons that always failed: `GhostWatching` instead, gated by `seatCan`.
    - With no published packs (the dev database has none), Bomb Link, Hivemind and Fib & Flame rounds never said what to answer: the built-in rounds now name a food, a fruit, or a sentence to finish (`roomEngine.ts` `dealModeRound`), with an engine test.
    - The host had no way from the forfeit screen back to the lobby, although the engine allows it: "Back to lobby (switch game)".
    - The Classic Prompt deck started with no cards and showed "#01 / 0": Start is disabled with a reason.
  - Copy: "1 STRIKES" (six places) and "1 VOTES" fixed (`strikeCount()` in `ArcadePrimitives.tsx`); Hivemind's summary no longer promises a "7s" lock-in; Deck + Jury's badge no longer says "500+ CARDS"; Pass & Play roster chips are labelled "Remove <name>".
  - E2E suite: `@playwright/test` 1.65.2 (exact), `playwright.config.ts` (installed Chrome, one worker, no web server, `E2E_BASE_URL`), `e2e/phones.ts`, `e2e/linked-party.spec.ts`, `e2e/entry-and-pass-play.spec.ts`, `test:e2e` script, Vitest skips `e2e/**`, `test-results/` and `playwright-report/` git-ignored. README "Local development" says how to run it.
  - New tasks P2.27–P2.31; D-051 (Proposed) records the choices beyond the plan.
- **Commits:** `4373cb3` docs: claim P2.26; `14b2e4c` P2.26: poll one room request at a time; a late answer never rolls back; `2329367` P2.26: make built-in rounds say what to answer when no pack is live; `985833a` P2.26: show play controls only to seats the engine lets act; `e9070a3` P2.26: fix copy that confused first-time players; `53ef480` P2.26: let the host leave a forfeit for the lobby; explain an empty deck; `6adcc3e` P2.26: add a Playwright end-to-end suite for the player flows; the docs commit with this entry. None pushed.
- **Verified:**
  - `pnpm typecheck` exit 0. `pnpm test`: `Test Files  11 passed (11)`, `Tests  132 passed (132)` (was 10 and 128; the new file is `src/client/roomSync.test.ts`, and none is in `e2e/`). Each partial commit was typechecked and tested on its own tree, exported from the index to a scratch folder.
  - `pnpm install --frozen-lockfile` accepts the lockfile.
  - `E2E_BASE_URL=http://localhost:3001 pnpm test:e2e`, three runs in a row: `4 passed (1.2m)`, `4 passed (56.5s)`, `4 passed (1.1m)` (a run just before also passed, `4 passed (1.0m)`).
  - Earlier versions of the suite played a Hivemind round and failed 3 times out of 4: the dev server stalled for 10–60 s (the machine had 0.1–0.8 GB of free memory and the server process was mostly paged out), so answers landed after the 10 s cutoff, and once the host role moved during a stall. Hence Deck + Jury and the long waits (D-051).
  - Test data on the Neon `dev` branch: rooms LC48 (exploration) and one room per e2e run, with test names (Tobi, Ada, Bola); they expire like any room. No `/admin` content added, and no admin account created (the optional studio check was skipped).
- **Half-done:** nothing for P2.26. Not verified: real phones (P2.17, P2.18 phone check); the other six linked modes, the eliminated-player screens and the Fake Olodo speaking order in automation (checked by hand once, P2.31). The dev database has no packs, prompts or stems, so every round uses the built-in content and Word Chain repeats "STR-" until P2.06 seeds it.
- **Next:** P2.19. For the user: D-051, P2.28 and P2.29.

### 2026-12-05 — Claude Code (Sonnet 5.5) — P2.18
- **Changed:**
  - No bezel. On a phone, `.phone-frame` fills the screen (`100dvh`, safe-area padding, `viewport-fit=cover`); wider screens get a centred 480 px column. The lab at `/studio/lab` keeps its bezels in `studio/lab/lab.css`.
  - CSS split: the Ops Studio section (1,550 lines) moved to `studio/studio.css`, loaded by `studio/layout.tsx`, and the lab rules moved to `lab.css`. The game CSS is now 2,698 lines.
  - Tokens: `@theme inline` adds the colour, font and radius tokens, and the body uses `text-ghost` and `min-h-dvh`. The screens are not rewritten in utilities yet; the plan says "as you touch it" (D-050).
  - Install:
    - `src/app/manifest.ts` (standalone, `start_url` `/play`);
    - build-time icons: `appIcon.tsx`, `icon.tsx`, `apple-icon.tsx`, and `/install-icon/192|512` for the manifest;
    - no PNG in git; `public/favicon.svg` deleted.
  - Audio: the first tap unlocks Web Audio, and sounds before it are skipped (`arcadeAudio.ts`).
  - No offline service worker (optional in the plan).
- **Commits:** `d17c26d` docs: claim P2.18; `911cf65` P2.18: full-screen phones, studio CSS split, installable app; the docs commit with this entry. None pushed.
- **Verified:**
  - `pnpm typecheck` clean. `pnpm test`: `Test Files  10 passed (10)`, `Tests  128 passed (128)`.
  - `pnpm build` exit 0. The pages are static as before; `/install-icon/192`, `/install-icon/512` and the favicon icons are ● and `/manifest.webmanifest` is ○.
  - `.next/server/app/index.html` links one CSS chunk, which contains no `admin-shell` (studio) rules.
  - Browser pane at 375×812 (mobile emulation):
    - `/` fills the screen: the frame is 375×812 and `scrollWidth` equals `innerWidth`, so there is no sideways scroll;
    - the page has the manifest link and `viewport-fit=cover`, and no studio CSS was found in its stylesheets;
    - `/play` is full screen with no sideways scroll.
  - At desktop width, `/` is a centred 480 px column, 674 px high, with no scroll.
  - `/install-icon/192` and `/512` return `image/png` (3,266 and 12,641 bytes), and `/install-icon/64` is 404.
- **Half-done:** these need a real phone and stay unchecked:
  - iPhone and Android screenshots (bezel, sideways scroll, notch);
  - sound on iOS after the first tap;
  - Chrome's install check (the browser pane fired no `beforeinstallprompt`);
  - the lab signed in, because the dev database has no admin.
- **Next:** the user's phone check (Waiting on the user, item 8); then P2.19.

### 2026-12-05 — Claude Code (Sonnet 5.5) — P2.17
- **Changed:**
  - The user asked to make the web app user ready and chose the player screens before P2.13–P2.16 (D-048, Accepted).
  - New pages:
    - `/` is a static landing screen with no catalog (`HomeScreen`).
    - `/play` is Pass & Play plus hosting.
    - `/join/<code>`, `/room/<code>` and `/tv/<code>` are static shells: `next.config.ts` rewrites them to `/join`, `/room` and `/tv`, and the screens read the code with `src/client/routes.ts`.
    - `/studio/lab` is the multi-phone lab (`PartyLab.tsx`, was `OlodoExperience.tsx`) behind the admin login. The single-phone tab is gone.
  - `PlayerDeviceFrame` takes `route`:
    - the address follows the screen (`history.replaceState`);
    - a real phone's seat is saved per room in `localStorage`;
    - `/room/<code>` with no seat sends the player to join;
    - real players start with an empty name;
    - on a real phone, TV STAGE opens `/tv/<code>`.
  - Invites and QR codes use `/join/<code>`, and `/?room=ABCD` redirects there. The studio links point at `/studio/lab`. Choices beyond the plan are in D-049 (Proposed).
- **Commits:** `e64005b` docs: claim P2.17; `5d58301` P2.17: real pages for play, join, room and TV; lab moves to studio; the docs commit with this entry. None pushed.
- **Verified:**
  - `pnpm typecheck` clean. `pnpm test`: `Test Files  10 passed (10)`, `Tests  128 passed (128)`, including the boundary test and a new `routes.test.ts`.
  - `pnpm build` exit 0. The route table shows `○ /`, `○ /play`, `○ /join`, `○ /room` and `○ /tv`, and `ƒ /studio` and `ƒ /studio/lab`.
  - Browser pane on `next dev` against Neon `dev`:
    - Home has no tab switcher. PLAY NOW goes to `/play`, and the hub to `/join`.
    - CREATE PARTY ROOM goes to `/room/PTMZ` with `olodo-seat-PTMZ` saved, and a reload of `/room/PTMZ` keeps "Tobi (YOU)".
    - `fetch('/?room=PTMZ')` lands on `/join/PTMZ?room=PTMZ`.
    - A second tab:
      - `/join/PTMZ` with the shared seat went back into the room;
      - after clearing the seat, `/join/PTMZ` showed the join tab with PTMZ filled in, and joining as Ada went to `/room/PTMZ`;
      - the host tab showed `LINKED DEVICES (2/10)`.
    - `/tv/ptmz` became `/tv/PTMZ`, showed the lobby with Tobi and Ada and no demo button, and polled the stage once a second.
    - `/studio/lab` signed out redirects to `/admin/login?redirect=%2Fstudio%2Flab`.
  - The QR payload is `joinUrl(origin, code)` (unit test).
- **Half-done:**
  - Not checked:
    - a phone scan of the QR code (it needs a phone on the same network, with the page opened by the LAN address);
    - `/studio/lab` signed in, because the dev database has no admin and creating one leaves permanent audit rows.
  - Test room PTMZ is on Neon `dev` and expires by itself.
- **Next:** P2.18 (full-screen layout, PWA), then P2.19. The user: a phone check once P2.18 lands.

### 2026-12-05 — Claude Code (Sonnet 5.5) — P2.12
- **Changed:**
  - `src/types/olodo.ts` → `src/shared/contract/types.ts`; `actionRules.ts`, `gameLimits.ts` and its test → `src/shared/game/` (both the engine and the screens use them).
  - `roomEngine.ts` and its test → `src/server/engine/`; `roomStore.ts`, `roomService.ts` and their tests → `src/server/rooms/`.
  - `PlayerDeviceFrame`, `LinkedPartyViews`, `TvStageView`, `ArcadePrimitives`, `OlodoExperience`, `arcadeAudio` and `qrEncoder` → `src/client/`; `OpsStudio.tsx` → `src/app/(frontend)/studio/_components/`. `src/components/` and `src/types/` are gone.
  - Every import updated, no re-export shims. No client screen used `next/*`, so step 3 needed no change. `tsconfig.json` unchanged (`@/*` covers the new folders).
  - New `src/boundaries.test.ts`: client code may import only `src/client`, `src/shared` and non-server packages; shared code only `src/shared`. A third test checks that the rule flags `next/link`, `payload`, `@payload-config`, `@/server/...`, a relative `../lib/payload` and `node:crypto`.
  - Paths fixed in README "Layout", AGENTS.md "Layout", AGENT_RULES §7.1, the ARCHITECTURE folder table, and P2.17's file list in PLAN.
  - D-047 (Proposed) records the choices beyond the plan.
- **Commits:** `ba8be54` docs: claim P2.12; `e820480` P2.12: split src into shared, server and client folders; the docs commit with this entry. None pushed.
- **Verified:**
  - `pnpm typecheck` clean. `pnpm test`: `Test Files  9 passed (9)`, `Tests  126 passed (126)`.
  - A planted `src/client/zzProbe.ts` importing `next/link` and `../server/rooms/roomService` made the boundary test fail with both listed; the probe was then deleted.
  - Contract tests from the new path on Neon `dev`: `Tests  13 passed (13)`.
  - `pnpm build` (Neon `dev`) exit 0; `/` prerenders as static, every route built.
- **Half-done:** none. CI runs after the next push.
- **Next:** P2.13 on the same branch. The user: push when ready, and review D-047.

### 2026-12-05 — Claude Code (Sonnet 5.5) — P2.10 acceptance on GitHub
- **Changed:** nothing in code. At the user's request, pushed `ce3afcb`..`b18a41c` on `phase2-hosting-move`. P2.10 marked done.
- **Commits:** the docs commit with this entry (not pushed yet).
- **Verified:** CI run 47496615723 on `b18a41c` succeeded at every step: install, typecheck, migrate (creating `live_rooms`, `room_presence` and `match_summaries` on Postgres 18), test, the drift check and build. The test log shows `src/lib/roomStore.test.ts (13 tests)`, which means the Postgres half ran (memory only would be 7), and `Tests  129 passed (129)`. This covers "20 parallel writes from the same version: exactly one wins" on Postgres in CI.
- **Half-done:** none.
- **Next:** P2.12 on the same branch.

### 2026-12-05 — Claude Code (Sonnet 5.5) — P2.10
- **Changed:**
  - Migration `20261205_075139_live_rooms`:
    - adds the `match-summaries` tables (generated);
    - adds raw-SQL `live_rooms (code PK, version, status, state jsonb, expires_at, created_at, updated_at)` with an `expires_at` index;
    - adds `room_presence (code → live_rooms ON DELETE CASCADE, seat_id, last_seen_at)`.
  - `src/lib/roomStore.ts` is rewritten:
    - `postgresRoomRepo(pool, saveMatchSummary)`: one SQL statement per write, with the compare-and-set `UPDATE … WHERE code = $1 AND version = $2`;
    - a matching `memoryRoomRepo`, `roomExpiresAt` (D-018 limits moved here) and `summarizeMatch`;
    - `payloadRoomRepo` is deleted.
  - `roomService.ts`:
    - expiry reads the stored `expiresAt`;
    - heartbeats go to `touchPresence` (the `presence` write kind is gone);
    - the first save into `victory` writes one match summary, and a failed summary is only logged;
    - the sweep is `deleteExpired`.
  - Engine: new `matchStartedAt` (set by START_MATCH) and `ENGINE_VERSION = 1`. `serializeRoomForDb` and `hydrateRoomDoc` are deleted.
  - New `match-summaries` collection: read by admin and operator, written only by the room service.
  - Routes use the Postgres repo (`roomContext.ts`). `/studio` lists unexpired rooms straight from `live_rooms` (`studioData.ts`). `party-rooms` is still registered but unused.
  - CI runs `pnpm test` after `pnpm payload migrate`. `pg` and `@types/pg` 8.20.0 are added as dev dependencies.
  - Docs: D-046 (Proposed); ARCHITECTURE's room write path.
- **Tests changed:**
  - The two P1.02 presence tests described the old design, a presence write on the room row. They now check that a heartbeat writes `room_presence` at most every 5 s with no room write or version bump, and that it still lands when every room write conflicts.
  - The serializer round-trip test became a JSON round-trip test, because the serializers are gone.
  - New: `roomStore.test.ts`, with 6 contract tests per repo plus `summarizeMatch`, and 2 match-summary tests in `roomService.test.ts`.
- **Commits:** `ce3afcb` docs: claim P2.10; the P2.10 commit and this docs commit.
- **Verified:**
  - Typecheck clean. Tests: `Test Files  8 passed (8)`, `Tests  123 passed (123)`.
  - Migration applied to the Neon `dev` branch; the drift check printed "Cancelled.".
  - Contract tests against Neon `dev`: `Tests  13 passed (13)`. That includes "20 parallel writes from the same version: exactly one wins" on Postgres.
  - End to end through the real routes on `pnpm dev` (12/12 PASS):
    - host and join made a `live_rooms` row (version 2);
    - a poll after 5 s wrote `room_presence` with version still 2;
    - a TV screen attached and read the stage;
    - START_MATCH, then REMOVE_PLAYER of the last opponent, gave `victory`;
    - exactly one `match_summaries` row was written (fake_olodo, 1 player, winner Host, engine 1, no token in it);
    - RETURN_TO_LOBBY wrote no second summary;
    - the `/studio` query listed the room.

    No server errors in the log. The test room and summary were deleted afterwards.
  - `grep -rn "'party-rooms'" src` matches only `src/collections/PartyRooms.ts` and the generated `src/payload-types.ts`. The config imports the collection object, so it does not contain the string.
- **Half-done:**
  - The acceptance line "in CI, 20 parallel `updateIfVersion` calls on one row give exactly one success" needs these commits pushed. Then check that the CI run's test step passes with the `postgres` contract tests, and mark P2.10 done.
  - The `/studio` page itself was not opened (it needs an admin login); its SQL was run directly.
  - Uncommitted files: none after this commit.
- **Next:** push (the user's OK), check CI, mark P2.10 done; then P2.12.

### 2026-12-05 — Claude Code (Sonnet 5.5) — P2.09
- **Changed:**
  - New `src/access/hasRole.ts` (`hasRole`, `userHasRole`, `ROLES`) replaces all eight `isPayloadAdmin` copies, following the PLAN matrix. Admins and operators read `party-rooms` and `audit-logs`; nobody writes either through the API. Party packs: editors and admins edit, operators read. Prompts, stems and media: editors and admins write. Game mechanics: operators and admins update.
  - `Admins` now has:
    - a `roles` select (`hasMany`, `saveToJWT`, default `editor`) that only admins can set; the first account always becomes `admin`;
    - `maxLoginAttempts: 5` and `lockTime: 10 min`;
    - each user can read and update only their own account (admins: all), and the list is hidden from non-admins;
    - an admin cannot delete themselves.
  - Audit: new `src/hooks/audit.ts` `writeAudit()` is the only writer. It runs in the caller's transaction and no longer swallows errors. Deletes, admin creation and role changes are logged. Entries store `actor` and `actorEmail`.
  - Migration `20261205_073700_roles_audit` adds `admins_roles`, the actor columns, and a trigger that rejects UPDATE, DELETE and TRUNCATE on `audit_logs`. The one exception is the FK nulling `actor_id` when an admin is deleted.
  - `@payloadcms/email-resend` 4.0.0-beta.11 is added (pinned). It is used when `RESEND_API_KEY` is set, with the sender from the new `EMAIL_FROM` var (`.env.example`, ACCOUNTS).
  - `/studio` shows rooms and the audit log only to admins and operators; editors get empty panels.
  - Docs: D-045 (Proposed); new P3.14 (app DB role cannot drop the trigger); ACCOUNTS Resend section.
- **Commits:** `bbb96e6` docs: claim P2.09; the P2.09 commit and this docs commit.
- **Verified:**
  - Typecheck clean. Tests: `Test Files  7 passed (7)`, `Tests  114 passed (114)`, including 4 new `hasRole` tests.
  - Migration applied to the Neon `dev` branch. The drift check printed "Cancelled." with nothing created.
  - Raw SQL on dev: `UPDATE` and `DELETE` failed with "audit_logs is append-only"; `TRUNCATE` failed (FK); rows stayed at 4.
  - REST against `pnpm dev`, 35 of 36 checks PASS:
    - the first account got `["admin"]`;
    - editor: cannot create admins, sees only their own account, cannot give themselves admin;
    - an admin cannot delete themselves;
    - operator: cannot edit a prompt or create a pack, can read packs and rooms, can update mechanics;
    - editor: cannot update mechanics, read rooms or read the audit log;
    - the API cannot create audit entries;
    - deletes and role changes were logged with actor and email;
    - after 5 wrong passwords the right one was refused with "This user is locked due to having too many failed login attempts.";
    - `/studio` returned 200 for all three roles;
    - deleting admins with audit entries worked and kept `actorEmail`;
    - an editor gets 404 on `/admin/collections/admins` and 200 on `/admin/account`.

    The one FAIL was the test script comparing JSON key order (Postgres returned `{after, before}`); the values were right.
  - forgot-password: the server log shows "Email attempted without being configured. To: '<test address>', Subject: 'Reset Your Password'".
  - Test admins removed. The dev branch now has 0 admins, 0 prompts and 17 audit entries; these are permanent now.
- **Half-done:**
  - The acceptance line "a reset email is sent (Resend test mode)" is not checked. It needs the user's Resend account, `RESEND_API_KEY` and `EMAIL_FROM` in `.env.local`. Then run `pnpm dev`, POST `/api/admins/forgot-password` for an account whose email is the Resend account's own address, and check Resend's log.
  - The create-first-user form still shows Roles = editor, though the hook saves `admin`.
  - `match-summaries` does not exist yet; P2.10 must give it `read: hasRole('admin', 'operator')`.
  - Uncommitted files: none after this commit.
- **Next:** P2.10 on the same branch. The user: the Resend account for P2.09, and review D-045.

### 2026-12-05 — Claude Code (Sonnet 5.5) — P2.08 acceptance on GitHub
- **Changed:** nothing in code. At the user's request, pushed `fa67761` on `phase2-hosting-move` and the probe branch `p208-drift-probe` (`222d04b`) to `justjokinglabs-stack/olodoo`. P2.08 marked done.
- **Commits:** the docs commit with this entry (not pushed yet).
- **Verified** (`gh run view`):
  - Run 47494074960 on `phase2-hosting-move`: completed, success.
    - Every step passed: install, typecheck, test ("Test Files 6 passed (6)"), the throwaway secret, migrate, the drift check ("Cancelled.", nothing created) and build ("Compiled successfully in 18.4s").
    - Migrate applied "20261205_064349_initial" and "20261205_065749_drafts" on the empty Postgres 18 service.
  - Run 47494112488 on `p208-drift-probe`: completed, failure, as intended.
    - The drift step created `20261205_072748_drift_check.ts`/`.json` and changed `index.ts`, then failed with "The Payload schema changed without a migration...".
    - Build was skipped.
  - Run 47493727565 on `main` (Figma version, typecheck and tests only): success.
  - The first push of `phase2-hosting-move` (`d35a7ac`) started no run, for an unknown reason. The next push did.
- **Half-done:** none. At the user's yes, `p208-drift-probe` was deleted on GitHub and locally (it was `222d04b`). The PLAN acceptance says "green on `main`"; that waits for the D-040 merge.
- **Next:** P2.09 on the same branch.

### 2026-12-05 — Claude Code (Sonnet 5.5) — repo move to justjokinglabs-stack/olodoo (D-044)
- **Changed:**
  - At the user's request, `origin` is `https://github.com/justjokinglabs-stack/olodoo.git` (public, the user's choice after a warning). The old remote is kept as `mupesa`.
  - The repo-local credential helper now reads the `justjokinglabs-stack` token. The user signed that account in to `gh` with the `workflow` scope.
  - Pushed `main` (`21f5f52`) and `phase2-hosting-move` (`d35a7ac`).
  - `/seed/` is git-ignored. AGENT_RULES §5.4 and §10.5, README, ACCOUNTS, ARCHITECTURE and PLAN P0.07 step 4 are updated. D-044 recorded; D-002 and D-024 marked amended. New task P0.09.
- **Commits:** the docs commit with this entry, on the branch (not pushed yet). `main` keeps the old private-repo wording until the branch merge (D-040).
- **Verified:**
  - Before the push, `git log -G` over both branches found no tokens, keys or database URLs with passwords. The only env file ever added is `.env.example`, names only.
  - `git ls-remote origin` lists both branches. CI on `main` passed (run 47493727565).
  - `seed/` shows as ignored in `git status --ignored`.
- **Half-done:** P2.08's CI run on `phase2-hosting-move` (see that task's entry).
- **Next:** the user decides P0.09 before committing any export.

### 2026-12-05 — Claude Code (Sonnet 5.5) — P2.08
- **Changed:** `.github/workflows/ci.yml` gets a `postgres:18` service, the database URLs and a `PAYLOAD_SECRET` made per run with `openssl rand` (masked). After typecheck and tests it runs `pnpm payload migrate`, a drift check, then `pnpm build`, with a 20-minute job timeout. The drift check runs `payload migrate:create drift-check --skip-empty` and fails if `git status --porcelain -- src/migrations` is not empty. The wrong `shortcut:` comment (build "in phase 3") is gone. A local branch `p208-drift-probe` adds one optional prompt field with no migration, for the acceptance run.
- **Deviations from PLAN:** `postgres:18`, not 17, to match Neon (D-039). `git status --porcelain` instead of `git diff --exit-code`, which misses untracked migration files. No `lfs: true`, because no LFS files are tracked yet. PLAN P2.08 is corrected.
- **Commits:** `95d7ba8` (claim) and the P2.08 commit after it, on the branch. `p208-drift-probe` is a local branch with one commit on top.
- **Verified (locally, on Neon `dev`; Docker is not installed):**
  - The workflow parses as YAML: one service, `postgres:18`, and the steps in order.
  - `payload migrate`: nothing pending.
  - The drift step as written in CI, clean: "Cancelled." with no file created, then "drift check: clean", exit 0.
  - With a probe field added to Prompts: it created `20261205_070638_drift_check.ts`/`.json` and changed `index.ts`, then printed the error and exited 1. The probe and its files were removed.
  - `pnpm build` already passed on this code in P2.05.
- **Half-done:** the acceptance needs GitHub runs, so P2.08 is BLOCKED on the user (Current status, item 8). Unproven until then: the `postgres:18` service and a migrate from empty on GitHub's runner.
- **Next:** P2.09 on the same branch.

### 2026-12-05 — Claude Code (Sonnet 5.5) — P2.05
- **Changed:**
  - Prompts, stems and party packs have `versions: { drafts: true, maxPerDoc: 25 }`; the game-mechanics global has `{ drafts: true, max: 25 }`.
  - Prompts and stems `read` gives admins everything and everyone else `_status: published` only; the trusted pack read in `serverCatalog.ts` filters the same way.
  - Ops Studio actions write `_status: 'published'`. `changesPublished()` in `revalidateCatalog.ts` skips revalidation for never-published draft saves, with 3 tests in `revalidateCatalog.test.ts`.
  - Migration `20261205_065749_drafts` adds `_status` and the version status columns, and drops NOT NULL on the required content columns (Payload does this for every draft-enabled collection). The user said yes in chat before it was applied. Types regenerated. D-043. PLAN P2.05 step 2 corrected: `draft: false` alone does not hide never-published drafts.
  - P2.05 builds on D-014 (Proposed), which the user started by asking for P2.05.
- **Commits:** `0687490` (claim) and the P2.05 commit after it, on the branch.
- **Verified:**
  - `payload migrate` on Neon `dev`: "Migrated: 20261205_065749_drafts". Content rows before: 0 prompts, stems, packs and mechanics.
  - Against `pnpm dev` with a throwaway local admin, via REST, 12/12 checks passed: a draft prompt stays off `/` on a fresh request and off the public API; publishing shows it on both; a draft edit over the published prompt leaves `/` on the published text; unpublishing removes it. The test prompt and admin were deleted afterwards, so the dev DB has 0 admins and first-register still works. 4 audit-log rows from the test remain.
  - typecheck clean; tests: Test Files 6 passed (6), Tests 110 passed (110); `pnpm build` exit 0, 10 routes.
- **Half-done:** none. The seed (P2.06) and the content import (P2.11) must write `_status: 'published'` (D-043). Nothing pushed.
- **Next:** P2.08 or P2.09 on the same branch; P2.06 once P0.07's export exists.

### 2026-12-05 — Claude Code (Sonnet 5.5) — P2.04
- **Changed:** Deleted `.figma/`, the `/.figma/make/[asset]` route, the GraphQL and GraphQL Playground routes, `src/lib/make-custom-code.tsx` and `src/lib/make-site-settings.ts` (the MCP `.well-known` route and `figma-image-loader.ts` went in P2.02). `layout.tsx` has static metadata, `noindex` kept until launch, no injected head or body code and no Google Analytics. `next.config.ts` lost the `FIGMA_*` env entries, `allowedDevOrigins`, `serverActions.allowedOrigins` and `output: 'standalone'`; `NEXT_PUBLIC_SITE_URL` comes from `PUBLIC_WEB_ORIGIN`. Package renamed `olodo-uprising`; `html-react-parser` removed. `.gitignore` and `.gitattributes` lost their Figma entries. `AGENTS.md` and AGENT_RULES §0, §1, §6.6 and §8 rewritten for the new platform (D-042); README updated.
- **Commits:** the P2.04 commit on branch `phase2-hosting-move`.
- **Verified:** `grep -rni figma src next.config.ts package.json` finds nothing (`payload-types.ts` included). typecheck clean after clearing a stale `.next/dev` cache; tests 107 passed (107); `pnpm build` exit 0 with 10 routes; the built `/` HTML has no `FIGMA_` string and carries `noindex, nofollow`.
- **Half-done:** the CI `shortcut:` comment about Figma env vars waits for P2.08 (CI builds). Nothing pushed; `main` still holds the Figma version (D-040).
- **Next:** P2.05 (versions and drafts on content) on the same branch, or P2.06 (seed script) once P0.07's export exists.

### 2026-12-05 — Claude Code (Sonnet 5.5) — P2.03
- **Changed:** `docker-compose.yml` (Postgres 18, matching Neon), `.env.example` (names only) with `!.env.example` in `.gitignore`, the initial migration `src/migrations/20261205_064349_initial` (55 tables), README "Local development". Package scripts lost their POSIX `NODE_OPTIONS=...` prefixes and `dev` is plain `next dev`, because pnpm runs scripts through cmd.exe on Windows. Docker is not installed, so at the user's choice local work uses a new Neon branch `dev` (`br-orange-cloud-bb21ycdw`); `.neon` pins it and `.env.local` holds its URLs plus a local-only `PAYLOAD_SECRET`. The Neon `main` credentials moved to the git-ignored `.env.neon`. D-041.
- **Commits:** `ad5ab9a` (WIP) and the P2.03 commit after it, on the branch.
- **Verified:** `payload migrate` on Neon `dev`: "Migrated: 20261205_064349_initial". `pnpm dev`: `/` rendered the home page and `/admin` redirected to "Create first user" (Payload's first-user registration overrides `Admins.access.create`). `pnpm build`: exit 0, 13 routes. typecheck clean; tests 107 passed (107).
- **Half-done:** the Docker path (`docker compose up -d` then migrate) is untested. Adding a second admin is blocked by `Admins.access.create: () => false` until P2.09. The build step `payload migrate && pnpm build` moves into `vercel.ts` in P2.07.
- **Next:** P2.04 (in progress on the same branch).

### 2026-12-05 — Claude Code (Sonnet 5.5) — P2.02
- **Changed:** On branch `phase2-hosting-move` (D-040), `src/payload.config.ts` uses `buildConfig` with `postgresAdapter` (uuid ids, `push: false`, `src/migrations`), `lexicalEditor()`, GraphQL off, and `vercelBlobStorage` under `storage` (media served from the Blob CDN). Removed `@payloadcms/figma` and `@payloadcms/plugin-mcp` plus `figma-image-loader.ts`, the MCP `.well-known` route and the Figma SSO `/admin/logout` route. `next.config.ts` uses `images.remotePatterns` for the Blob host. Admins now have Payload's own password auth. Local tag `figma-final` on `0cf56d9` (not pushed).
- **Deviations from PLAN:** Payload 4 has no `sharp` option and takes storage adapters under `storage`; PLAN P2.02 is corrected.
- **Commits:** `21f5f52` (on main: accept D-007, claim P2.02); `3de7a2b` P2.02 and this docs commit (on the branch).
- **Verified:** `pnpm exec payload generate:importmap` and `generate:types` ran clean (ids stay `string`); `pnpm typecheck` clean; `pnpm test`: Test Files 5 passed (5), Tests 107 passed (107).
- **Half-done:** not booted yet (P2.03: no migrations exist, no `PAYLOAD_SECRET`, no Blob token). `.env.local` points at Neon `main`; P2.03 should use a Neon `dev` branch (or Docker) for local work. Figma-only files listed in P2.04 are still present.
- **Next:** P2.03 on the same branch. The user: P0.07, then decide when to merge the branch (D-040).

### 2026-12-05 — Claude Code (Sonnet 5.5) — P2.01 (Neon part)
- **Changed:** At the user's request, created Neon project `holy-union-59247842` ("Olodo Uprising Game And Admin Studio", `aws-us-east-1`, Postgres 18) in org `org-billowing-heart-50175972` under `justjokinglabs@gmail.com`, via `neon init --no-config` with CLI profile `olodo`. `.env.local` and `.neon` are written and git-ignored; `.gitignore` gained `.neon`. Recorded D-039 and the ACCOUNTS.md status.
- **Commits:** the docs commit after this entry.
- **Verified:** `neon orgs list --profile olodo` shows the org; `neon branches list` shows `main` ready; a `select current_database(), version()` over `DATABASE_URL` returned `neondb` and Postgres 18.7.
- **Half-done:** nothing in the app reads the Neon variables yet (P2.02). D-007 itself is still Proposed. Free plan restore window (6 hours) is short of D-026.
- **Next:** the user accepts D-007, then P2.02–P2.04; the Vercel project (P2.07) connects to this Neon project.

### 2026-11-27 — Claude Code (Sonnet 5.5, coordinator) + 1 agent — P1.23
- **Changed:** `REMOVE_PLAYER` calls `repairRoundAfterRemoval()` (no extra version bump). Outcomes: fewer than 2 seats left → victory; fake_olodo impostor removed → round ends with no strike and a new round; other fake_olodo seat → their clue and votes dropped, turn passes on; bomb_link holder → bomb back to the previous holder or the next seat, fuse at least 3.5 s; hivemind and fib_flame → their entries dropped and the phase advances if everyone left is done; crossfire active board → fresh board, no strike; word_jury and prompt_jury hot seat → moves to the next seat with the same challenge, votes reset, at least 8 s. Recorded as G-024.
- **Commits:** claim `a306b64`; agent `3bc8786`; merge commit on `main`.
- **Verified:** `pnpm typecheck` clean; `pnpm test`: Test Files 5 passed (5), Tests 107 passed (107).
- **Half-done:** not previewed (P1.21). Untested: fake_olodo voting, last_stand and reveal removal; hivemind and fib reveal removal; bomb previous-holder fallback. Removing a non-hot-seat juror does not re-check an already-met verdict threshold. The P1.22 test now removes the hot seat directly, since `REMOVE_PLAYER` moves it.
- **Next:** user items P0.07, P0.08, how code reaches Figma Make; then P1.21.

### 2026-11-27 — Claude Code (Sonnet 5.5, coordinator) + 3 agents — phase 1 wave 2
- **Changed:**
  - P1.08: `GET /api/rooms` removed; `POST /api/rooms/[code]/viewers` mints TV tokens (max 2, hash only); stage route needs the Bearer token (401 `TOKEN_INVALID`); host-only `REMOVE_VIEWER` and `TOGGLE_ROOM_LOCK`; joins on a started or locked room return 409 `ROOM_LOCKED`; the lobby lists TV screens.
  - P1.16: bots clue only on their turn, end phases with `allAliveAnswered`, vote at random, and no longer read hidden state.
  - P1.22: `triggerStrikeForfeit` deals the next round (or ends the match) when every failing seat has gone.
  - P1.24: `JURY_VERDICT` requires the round, else `PHASE_MISMATCH`.
  - P1.25: action buttons gated by the shared rule table, now in `src/lib/actionRules.ts`.
  - P1.26: `MECHANIC_LIMITS` in `gameLimits.ts` is the single source for studio timer ranges (bluff slider was 12–40, now 10–45).
- **Commits:** claim `5d67092`; agents `c7f5d19`, `21763e4`, `a286958`, `5a853d4`; merge commit on `main` (conflict in `roomEngine.ts`: the new viewer and lock rules moved into `actionRules.ts`).
- **Verified:** `pnpm typecheck` clean; `pnpm test`: Test Files 5 passed (5), Tests 98 passed (98).
- **Half-done:** no preview checks (lobby TV block, TV 401 flow, lab token handoff, button gating, jury round); all wait on P1.21. The 10-step timeout cap in `roomService` has no test now (the cap test relied on the P1.22 bug). Gameplay buttons still show to eliminated seats; the engine rejects them. Schema gaps for the user: `defaultStrikeThreshold` is 1–99 in the schema vs 1–5 in code (P1.20); `bombMinFuseSeconds`/`bombMaxFuseSeconds` have no clamp or slider.
- **Next:** P1.23; user items P0.07, P0.08, how code reaches Figma Make.

### 2026-11-27 — Claude Code (Opus 5.5, coordinator) + 3 agents — phase 1 wave 1
- **Changed:** Three agents worked in parallel git worktrees, one task per commit, test-first:
  - engine-rules (P1.03, P1.11, P1.06, P1.09, P1.10): random Fib & Flame option ids; shuffled deck per room; strikes once per outcome; eliminated seats rejected from gameplay; an `ACTION_RULES` table (who, status, alive) that fails closed.
  - room-service (P1.07, P1.02, P1.15, P1.12, P1.14): `roomStore.ts` + `roomService.ts` with compare-and-set writes and retries; thin routes via `roomContext.ts`; throttled heartbeat and 20 s failover; timeout catch-up and idle expiry (410); 256-bit bearer seat tokens stored hashed; `clientActionId` replay and `expectedVersion`.
  - data-studio (P1.05, P1.01, P1.04, P1.17, P1.18): `/studio` behind admin login; `serverCatalog.ts` (server-only) vs `getPublicCatalog()`; party-packs and audit-logs admin-only; `gameLimits.ts` strike limit 1–5 everywhere; fake KPIs and copy removed; unused settings read-only; catalog uncapped.
  - Coordinator: merged all three into `main`, resolved conflicts (routes now use `getServerCatalog` and clamp the strike default; kept both deck and action-tracking fields in the engine; fixed stale `auditLogs` fixtures), excluded `.claude/` from Vitest and tsc, added D-031–D-036, G-021, G-022 and tasks P1.22–P1.27.
- **Commits:** branches `worktree-agent-a7fb7adce7cc809dd` (engine), `worktree-agent-a8add3e1d029059fd` (room-service), `worktree-agent-a0b3cd3ca6b7e3117` (data-studio); merges `c69413b`, `0579eb5`, `663a03e`; worktree exclude `c022d98`.
- **Verified:** `pnpm typecheck` exit 0; `pnpm test` → `Test Files 5 passed (5)`, `Tests 73 passed (73)`; greps: no `getCachedGameCatalog`, no `secret=` in URLs, no `payload.update(` in room routes, no silent `return {}` in the engine, no `secretWord`/`truthAnswer` in the public catalog or page.
- **Not verified (needs the Figma preview, P1.21):** `/studio` redirect for anonymous users; page source of `/` free of secrets; anonymous `/api/party-packs` and `/api/audit-logs` denied; rooms still deal pack content; heartbeat keeps the host for 2 minutes idle; tokens never in request URLs; expiry sweep query works on Figma's adapter; `/` static and `/studio` dynamic in `verify-deploy`; bot rooms vs 409 on host actions; a full play-through with the new error shape.
- **Resume at:** wave 2 (see Current status → Next tasks). Nothing half-done; no uncommitted work.

### 2026-11-26/27 — Claude Code (Opus 5.5) — P0.01–P0.05, P0.06 started
- **Changed:**
  - Initialised git with LF endings (`.gitattributes`: `* text=auto eol=lf`) and executable `.figma/make` scripts. The baseline commit is authored as anesumupesa@gmail.com.
  - Phase 0:
    - a Vitest suite for `src/lib/roomEngine.ts` (13 passing tests, plus 7 `it.fails` tests reproducing known blockers);
    - `pnpm typecheck` (`next typegen && tsc --noEmit`) and `pnpm test`;
    - removed `ignoreBuildErrors`;
    - GitHub Actions CI (frozen-lockfile install, typecheck, tests). There is no build step, because the build needs Figma platform env vars.
  - Pushed to `origin` (`github.com/Mupesa/Olodo`). The repo was made private on 2026-11-27.
  - Wrote the production roadmap (a Claude Doc, now a read-only mirror) and `docs/ARCHITECTURE.md`, from three design reviews.
  - 2026-11-27: three parallel agents are writing the agent doc set. This one wrote `docs/PLAN.md` (85 tasks: P0 8, P1 21, P2 25, P3 13, P4 13, Scale 5) and this checklist. The others write DECISIONS, ACCOUNTS, AGENT_RULES, README and the agent entry points.
- **Commits:** `716b119` "Baseline: Olodo Uprising as exported from Figma Make"; `86de750` "Phase 0: engine tests, enforced typecheck, CI workflow". The doc set is not committed.
- **Verified:**
  - 2026-11-27, `vitest run` under Node 24.22.3 (Volta) printed `Tests  13 passed | 7 expected fail (20)`.
  - `git rev-parse --short origin/main` printed `86de750`.
  - `git ls-files -s .figma/make` shows `100755` on all seven scripts.
  - `grep ignoreBuildErrors next.config.ts` finds nothing.
  - CI run 45888054445 passed (verified 2026-11-27 by Claude Code via `gh run watch` using the Mupesa account; the machine's default gh account cannot see the private repo — use `GH_TOKEN=$(gh auth token --user Mupesa)`).
- **Half-done:**
  - P0.06: the docs are written but neither reviewed nor committed.
  - Uncommitted files: `docs/` (all of it), plus `README.md`, `AGENTS.md` and `.agents/rules/` from the parallel agents.
- **Next:**
  - User: P0.07 (urgent), P0.08, then the P0.06 review.
  - Agents: P1.03.

## Phase 0 — Foundation (7/9)

- [x] P0.01 — Git repo, LF line endings, private remote (`716b119`; private since 2026-11-27)
- [x] P0.02 — Pin the toolchain (`.mise.toml` and `ci.yml`: Node 24.22.3, pnpm 10.34.3)
- [x] P0.03 — Engine tests, including known-bug tests (`86de750`)
- [x] P0.04 — Typecheck in the build and CI (`86de750`; CI run 45888054445)
- [x] P0.05 — Roadmap and architecture docs (written 2026-11-27; committed with P0.06)
- [x] P0.06 — Agent doc set · needs user
- [ ] P0.07 — Export content out of Figma's database · needs user
- [x] P0.08 — Decide the hosting move (D-007) · needs user
- [ ] P0.09 — Decide where secret answers live now that the repo is public · needs user

## Phase 1 — Fix the launch blockers (on Figma Make) (10/27)

- [ ] P1.01 — Blocker 1: secret answers and audit logs stay on the server — BLOCKED: code merged (663a03e); runtime checks need the Figma preview (P1.21)
- [ ] P1.02 — Blocker 2: save the heartbeat so the host stays host — BLOCKED: code merged (663a03e); runtime checks need the Figma preview (P1.21)
- [x] P1.03 — Blocker 3: random Fib & Flame option IDs
- [x] P1.04 — Blocker 4: one strike-threshold limit in code
- [ ] P1.05 — Blocker 5: Ops Studio behind login at `/studio` — BLOCKED: code merged (663a03e); runtime checks need the Figma preview (P1.21)
- [x] P1.06 — Blocker 6: strikes apply once per outcome
- [ ] P1.07 — Blocker 7: compare-and-set room writes — BLOCKED: code merged (663a03e); runtime checks need the Figma preview (P1.21)
- [ ] P1.08 — Blocker 8: no public room list; TV viewer tokens; lobby-only joins — BLOCKED: code merged; runtime checks need the Figma preview (P1.21)
- [x] P1.09 — Blocker 9: eliminated players cannot act
- [x] P1.10 — Blocker 10: who may act, and when
- [x] P1.11 — Blocker 11: a shuffled content deck per room
- [ ] P1.12 — Blocker 12: seat tokens in the Authorization header, hashed — BLOCKED: code merged (663a03e); runtime checks need the Figma preview (P1.21)
- [ ] P1.13 — Prove Figma's conditional update is atomic · needs user
- [x] P1.14 — Retry-safe actions with `clientActionId`
- [ ] P1.15 — Room lifecycle: catch up all due timeouts, expire idle rooms — BLOCKED: code merged (663a03e); runtime checks need the Figma preview (P1.21)
- [ ] P1.16 — Bots play fair — BLOCKED: code merged; runtime checks need the Figma preview (P1.21)
- [x] P1.17 — Copy and studio numbers tell the truth
- [ ] P1.18 — Unused settings are marked; the catalog is not capped at 100 — BLOCKED: code merged (663a03e); runtime checks need the Figma preview (P1.21)
- [ ] P1.19 — Check what Figma view-only users can do in `/admin` · needs user
- [ ] P1.20 — Align the strike-threshold schema limits · needs user
- [ ] P1.21 — Phase 1 release on Figma Make, with a 3-phone smoke test · needs user
- [ ] P1.22 — Deal the next round when every failing player is gone — BLOCKED: code merged; runtime checks need the Figma preview (P1.21)
- [ ] P1.23 — Removing a key player mid-round keeps the round playable — BLOCKED: code merged; runtime checks need the Figma preview (P1.21)
- [ ] P1.24 — Late jury votes cannot land on the next round — BLOCKED: code merged; runtime checks need the Figma preview (P1.21)
- [x] P1.25 — Hide buttons a seat cannot use
- [x] P1.26 — Studio slider ranges match the schema
- [ ] P1.27 — Stop inventing stem statistics · needs user

Known-bug tests still marked `it.fails` in `src/lib/roomEngine.test.ts`: 7 of 7. Their fixes are P1.03, P1.06 (two tests), P1.09 and P1.10 (three tests).

## Phase 2 — Move to Vercel + Neon, then build the real web product (7/31)

- [ ] P2.01 — Create the hosting accounts · needs user — PARTLY DONE: Neon project created 2026-12-05 (D-039); Vercel and Blob still to create
- [x] P2.02 — Payload on Postgres and Vercel Blob — on branch `phase2-hosting-move`
- [ ] P2.03 — Local development on Docker Postgres, migrations in the build — BLOCKED: verified on a Neon `dev` branch; the Docker path is untested because Docker is not installed (branch `phase2-hosting-move`)
- [x] P2.04 — Remove Figma-only code and rules — on branch `phase2-hosting-move`
- [x] P2.05 — Versions and drafts on content — on branch `phase2-hosting-move`
- [ ] P2.06 — Idempotent seed script
- [ ] P2.07 — Vercel project, environments and preview databases · needs user
- [x] P2.08 — CI builds and checks migrations — on branch `phase2-hosting-move`; CI runs 47494074960 (green) and 47494112488 (probe fails the drift check)
- [ ] P2.09 — Admin login, roles and a tamper-proof audit log — BLOCKED: built and verified on branch `phase2-hosting-move` except the reset email through Resend, which needs the user's Resend account and key
- [x] P2.10 — Rooms move to a `live_rooms` table — on branch `phase2-hosting-move`; CI run 47496615723 ran the Postgres contract tests (129 tests passed)
- [ ] P2.11 — Cut over from Figma Make to Vercel · needs user
- [x] P2.12 — Folder boundaries: shared, server, client
- [ ] P2.13 — Engine refactor: injected randomness and clock, versioned state
- [ ] P2.14 — `/api/v1` contract with zod schemas and stable errors
- [ ] P2.15 — Cheap polling: 304 replies and timed bomb urgency
- [ ] P2.16 — `useRoom` hook, platform layer, saved seats
- [ ] P2.17 — Real routes and `/join/[code]` links — BLOCKED: built and verified in the browser pane on branch `phase2-hosting-move`; a phone scan of a QR code waits on the user's phone check (with P2.18)
- [ ] P2.18 — Full-screen phone layout on Tailwind tokens, installable PWA — BLOCKED: built and verified in the browser pane on branch `phase2-hosting-move`; the iPhone and Android screenshots, iOS sound and Chrome's install check wait on the user's phone check
- [ ] P2.19 — Accessibility pass
- [ ] P2.20 — Pass & Play as a pure reducer
- [ ] P2.21 — Finish the Classic Deck
- [ ] P2.22 — Content editing in the Payload admin
- [ ] P2.23 — `/studio` keeps live operations, with real numbers
- [ ] P2.24 — Decide the open game rules · needs user
- [ ] P2.25 — Word Chain validation as decided
- [x] P2.26 — End-to-end browser test of the player flows — on branch `phase2-hosting-move`
- [ ] P2.27 — Leaving a room really leaves it
- [ ] P2.28 — Decide the Fake Olodo vote edge cases · needs user
- [ ] P2.29 — Host failover after a server stall · needs user
- [ ] P2.30 — Time a room request from when it arrives
- [ ] P2.31 — End-to-end coverage of every linked mode

## Phase 3 — Harden, then launch publicly on the web (0/14)

- [ ] P3.01 — Decide the launch scope: markets, languages, bots · needs user
- [ ] P3.02 — Create the launch-operations accounts · needs user
- [ ] P3.03 — Abuse protection: rate limits, BotID, bots per P3.01
- [ ] P3.04 — Content Security Policy and security headers
- [ ] P3.05 — Sentry, health check and alerts
- [ ] P3.06 — Scheduled cleanup, backups and a restore drill
- [ ] P3.07 — A real profanity filter
- [ ] P3.08 — Playwright smoke test on every preview, gated rollout
- [ ] P3.09 — 100-room load test and a cost check · needs user
- [ ] P3.10 — Host failover on real Nigerian mobile networks · needs user
- [ ] P3.11 — Privacy policy, terms and analytics · needs user
- [ ] P3.12 — Re-check Payload 4 stable before launch · needs user
- [ ] P3.13 — Public web launch · needs user
- [ ] P3.14 — A database role that cannot drop the audit trigger

## Phase 4 — Android and iOS apps (0/13)

- [ ] P4.01 — Decide the business model · needs user
- [ ] P4.02 — Developer accounts and app identity · needs user
- [ ] P4.03 — Vite build of the player screens in `mobile/`
- [ ] P4.04 — API ready for the apps
- [ ] P4.05 — Capacitor 8 shells for iOS and Android
- [ ] P4.06 — Native platform layer and in-app QR scanner
- [ ] P4.07 — Universal links and Android app links
- [ ] P4.08 — Offline Pass & Play catalog
- [ ] P4.09 — Bot protection inside the apps
- [ ] P4.10 — Release pipeline to TestFlight and Play internal testing · needs user
- [ ] P4.11 — Store listings, age ratings and privacy labels · needs user
- [ ] P4.12 — Closed testing on TestFlight and Google Play · needs user
- [ ] P4.13 — Store submission and release · needs user

## Scale step — WebSockets when load demands it (0/5)

- [ ] S.01 — Watch the scale triggers
- [ ] S.02 — Upstash Redis and WebSocket tickets · needs user
- [ ] S.03 — Push each seat its own view
- [ ] S.04 — WebSocket transport in `useRoom`, with polling fallback
- [ ] S.05 — Five-character room codes

## Not in the plan yet

Work found after 2026-11-27 goes here first, then into PLAN.md with the next free ID in its phase (AGENT_RULES.md §3.3). Use one line each: date, who found it, what it is, the file or area, and the proposed phase.

- 2026-12-05, Claude Code (Sonnet 5.5), P2.09: the app connects to Postgres as the table owner, so it could drop the audit trigger; a separate app role closes that (`src/migrations/20261205_073700_roles_audit.ts`). Added as P3.14.
- 2026-12-05, Claude Code (Sonnet 5.5), user request: play every player flow end to end in real browsers, fix what is broken and leave a repeatable Playwright test (`e2e/`). Takes P3.08 step 1 early. Added as P2.26.
- 2026-12-05, Claude Code (Sonnet 5.5), P2.26: "Leave room" only forgets the seat on the phone; the seat stays in the room and guests cannot leave mid-match (`src/client/PlayerDeviceFrame.tsx` `leavePartyRoom`, engine). Added as P2.27.
- 2026-12-05, Claude Code (Sonnet 5.5), P2.26: in Fake Olodo the impostor is struck along with the group when an innocent is framed, and vote ties go to the lowest player ID (G-005, `resolveFakeOlodoVotes`). Needs the user. Added as P2.28.
- 2026-12-05, Claude Code (Sonnet 5.5), P2.26: a server stall over 20 s moves the host role to whichever phone is answered first (G-021, `evaluateRoomTimeouts`). Needs the user. Added as P2.29.
- 2026-12-05, Claude Code (Sonnet 5.5), P2.26: room requests take their time after loading Payload and the catalog, so a slow or cold server judges in-time taps late (`src/app/api/rooms/roomContext.ts`). Added as P2.30.
- 2026-12-05, Claude Code (Sonnet 5.5), P2.26: the e2e suite plays one linked mode; the other six, the eliminated-player screens and the Fake Olodo speaking order were checked by hand once (`e2e/`). Added as P2.31, after P3.08.
