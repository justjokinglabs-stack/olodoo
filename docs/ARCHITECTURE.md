# Olodo Uprising — Architecture & Tech Stack

> Source of truth for the target architecture. Written 2026-11-27 from three design reviews (game server, platform, frontend/mobile) with key claims checked against the code and npm.
> A read-only mirror exists as a Claude Doc: https://claude.ai/artifact/KESDhc1GmvdhdNpbU89HZm — **edit this file, not the mirror.**
> Decisions taken from this document are recorded in [DECISIONS.md](DECISIONS.md). Work is tracked in [PLAN.md](PLAN.md) and [CHECKLIST.md](CHECKLIST.md).

Olodo Uprising stays one Next.js codebase that serves the website, the game API and the content admin. The Android and iOS apps are Capacitor shells around the same player screens, calling the same `/api/v1`. The biggest changes are leaving Figma Make for Vercel + Neon Postgres at the start of phase 2, moving live rooms out of the CMS into their own table, and polling cheaply at launch with WebSockets ready for scale.

## At a glance

```mermaid
flowchart TB
  subgraph Clients
    PB["Phone browsers<br/>/play /join /room<br/>installable PWA"]
    MA["Mobile apps<br/>Capacitor 8 shell<br/>bundled screens"]
    TV["TV screen<br/>/tv/[code]<br/>viewer token"]
    OP["Operators<br/>/admin: content<br/>/studio: live rooms"]
  end
  subgraph Vercel["Vercel · one Next.js app"]
    API["Game API /api/v1<br/>zod contract, bearer tokens<br/>polling now, WebSockets later"]
    ENG["Room engine<br/>server-only TypeScript<br/>rules, timers, private views"]
    CMS["Payload CMS<br/>prompts, stems, packs<br/>admin login, roles, drafts"]
  end
  REDIS["Upstash Redis<br/>pub/sub for WebSockets<br/>(added at the scale step)"]
  NEON["Neon Postgres<br/>live_rooms table<br/>Payload content, backups"]
  BLOB["Vercel Blob<br/>media uploads<br/>served from the CDN"]
  PB & MA & TV -->|actions and state over HTTPS| API
  OP -->|login + roles| CMS
  API --> ENG
  CMS --> ENG
  Vercel -.->|pub/sub, later| REDIS
  Vercel -->|rooms and content| NEON
  Vercel -->|media| BLOB
```

Every player-facing client talks to the same `/api/v1`; operators use the Payload admin and `/studio`. Vercel's Firewall, BotID and Schedules sit around the app, and Sentry watches all clients. Redis arrives only at the scale step.

## Tech stack

Most of the stack is already in the code. The changes are the database, hosting, the room store, realtime and the mobile shell.

| Layer | Choice | Status | Why | Alternative |
| --- | --- | --- | --- | --- |
| Language, runtime | TypeScript 6, Node 24 LTS, pnpm 10 | In place | Pinned in `.mise.toml` | — |
| Web framework | Next.js 16 App Router, React 19 | In place | Static pages and server routes in one app | — |
| Styling | Tailwind CSS v4 with design tokens | Migrating from 4,350 lines of hand-written CSS | Project standard | CSS Modules |
| Game engine | Pure TypeScript module, server-only, randomness and clock injected | Refactor | Testable and portable | — |
| API contract | REST `/api/v1`, zod 4 schemas, generated OpenAPI | New | One contract for web and native apps | tRPC (web-only) |
| Room store | Payload collection with compare-and-set writes, then a Postgres `live_rooms` table | Fix now, move later | Atomic writes without CMS overhead | Redis |
| Realtime | Polling with 304 replies at launch, then WebSockets on Vercel + Upstash pub/sub | New | Cheapest path that works on today's host | Cloudflare Durable Objects |
| CMS | Payload 4.0.0-beta.11, pinned | In place | Content is already modelled | Payload 3.94 stable (a downgrade) |
| Database | Neon Postgres via the Vercel Marketplace | New | A database branch per preview | Supabase Postgres |
| Media | Vercel Blob with the Payload adapter | New | Official adapter, CDN delivery | S3 / Cloudflare R2 |
| Admin login | Payload's own login with roles; Resend for reset emails | New | Replaces Figma sign-in; no extra vendor | Google sign-in plugin |
| Hosting | Vercel (Fluid compute) | New | WebSockets, Schedules, Firewall, BotID, previews | Cloudflare |
| Scheduled jobs | Vercel Schedules | New | Room cleanup, nightly backups | — |
| Monitoring | Sentry + Vercel Observability | New | Sentry also covers the mobile apps | Vercel only |
| Tests | Vitest (unit), Playwright (smoke) | Vitest in place | Engine tests exist since phase 0 | — |
| CI/CD | GitHub Actions + Vercel Git integration | Actions in place | Preview per pull request, gradual rollout | `vercel deploy --prebuilt` from Actions |
| Mobile | Capacitor 8 with a bundled Vite build of the player screens | New | Reuses the web UI; works offline | React Native / Expo (a UI rewrite) |

## Game server and realtime

The server stays the single source of truth for every room. Phones send actions over HTTP and receive state by polling at launch, then over WebSockets once traffic justifies it.

**Where rooms live.**

- **While still on Figma Make:** rooms stay in the `party-rooms` Payload collection, but every write becomes a compare-and-set. It updates only if `version` is unchanged; on a conflict it re-reads, re-applies and retries up to 3 times, then returns 503. Figma's database adapter has no real transactions (`beginTransaction` is a no-op), and its conditional `updateOne` returns `null` when no row matched (checked in the installed `@payloadcms/figma` package). Whether Figma applies that check atomically is unproven: run 20 parallel writes against a preview and expect exactly one success before relying on it.
- **After the hosting move:** rooms leave Payload for a plain `live_rooms` Postgres table (code, version, status, state as JSONB, expiry). Writes are a single `UPDATE … WHERE code = $1 AND version = $2`, sent through Payload's own `pg` pool (`payload.db.pool`, D-046). Presence goes to a separate `room_presence` table, so heartbeats never touch the room row. Rooms are short-lived, write-heavy and hold player secrets, which suits neither CMS hooks nor the admin UI. Payload keeps only a `match-summaries` collection for stats. (Payload's Postgres adapter also has an undocumented `updateOne({ options: { atomic: true } })` row-lock path in 4.0.0-beta.11 — do not depend on it.)
- **Presence** (who is still connected) is stored separately per seat, written at most every 5s, and never bumps the room version, so heartbeats cannot collide with game actions.

**Transport.** Rough monthly compute cost for 6 phones and a TV per room, 120 peak hours a month, database excluded. Estimates from list prices, not measurements.

| Option | 100 rooms | 1,000 rooms | Verdict |
| --- | --- | --- | --- |
| Polling as today (every 1–1.1s) | ~$220 | ~$2,200 | Replace |
| Polling with an "unchanged" (304) reply, 1s in timed phases, 2–3s otherwise | ~$140 | ~$1,400 | **Launch** |
| WebSockets on Vercel + Upstash Redis pub/sub | ~$30 | ~$150–300 | **Scale step** |
| Cloudflare Durable Objects (one owner per room) | ~$75 | ~$700–850 | Alternative if not on Vercel |
| Ably / Pusher | Per-user pricing | Poor fit for one-off party guests | No |

- Switch to WebSockets when any of these happens: sustained peaks above about 300 rooms, a polling bill over $300 a month, or more than 1.5s (p95) from a tap to the other phones updating.
- With WebSockets, actions stay HTTP POSTs. After each write the server publishes `room:v43`, and every instance holding sockets for that room pushes each seat its own filtered view.
- Vercel limits to design for: connections close after 800s (clients reconnect), 1,024 sockets per instance, and old connections stay on the old deployment after a release (store an engine version in the room).
- Prerequisite for the 304 reply: the bomb's urgency is computed from the clock today (`roomEngine.ts` `projectRoomForPlayer`), so it would freeze. Urgency changes must become timed state changes that bump `version`.

**Timers and lifecycle.**

- Keep lazy timers: state advances when a request arrives. Fix one gap: today `evaluateRoomTimeouts` advances only one phase per request; loop until nothing changes (with a cap).
- Host failover after 20s without a heartbeat, promoting the most recently seen human player (seen within 10s). The promotion itself is a compare-and-set write.
- Rooms expire: 30 min idle in the lobby, 20 min idle in a game, 15 min after it ends; reads after that return 410. An hourly Vercel Schedule deletes rooms expired for over a day. On Figma, room creation sweeps a few expired rooms instead.
- Seats survive a refresh: the token lives in `localStorage` on the web and in device storage (Capacitor Preferences) in the apps.

**Identity and abuse.**

- Players get a 256-bit random token, sent as `Authorization: Bearer`, stored only as a SHA-256 hash, compared in constant time. Today it is 96 bits, stored in plain text and sent in the URL query string.
- The TV gets a viewer token for one room; at most 2 per room, and the host can remove them. The public list of room codes is deleted.
- The 4-character code space is 32⁴ ≈ 1 million codes. Joining only in the lobby, host lock and kick, and rate limits keep guessing useless; move to 5 characters above about 5,000 live rooms.
- Rate limits: create 5/min per IP, join 20/min per IP (10 failed codes per 10 min), actions 3/s per seat (burst 8). Nigerian carriers put many users behind one IP (CGNAT), so limits key on the token where possible and IP limits stay generous.

**API v1.** One contract for the website and the apps.

- Routes: `POST /api/v1/rooms`, `POST /rooms/{code}/seats` (join), `POST /rooms/{code}/viewers` (TV), `GET /rooms/{code}/state` (304 or state, via `If-None-Match: "v42"`), `POST /rooms/{code}/actions`, `DELETE /rooms/{code}/seats/me`, `GET /rooms/{code}/stage`, `GET /meta` (minimum app version per platform, server time). Later: `GET /rooms/{code}/live?ticket=` for WebSockets.
- Every action carries a `clientActionId`; the server remembers the last 32 per seat and replays the stored result for a duplicate, so retries from flaky networks are safe. Host actions that advance a phase also send `expectedVersion`.
- Every action declares who may send it and in which phase (implemented as `ACTION_RULES` in `roomEngine.ts`, D-031). Eliminated players are rejected from gameplay but may heckle and, if host, still run the room and resolve forfeits. This closes the strike, vote and hot-seat bugs.

| Action | Who | When |
| --- | --- | --- |
| CONFIGURE_ROOM, ADD_DEMO_BOT | host | lobby |
| START_MATCH | host | lobby or victory |
| TOGGLE_READY | any seat | lobby |
| REMOVE_PLAYER | host | any |
| SKIP_AFK_PHASE | host | playing |
| RETURN_TO_LOBBY | host | playing, forfeit or victory |
| CONFIRM_ROUND_OUTCOME | host + `expectedVersion` | status `playing`, phase reveal/cleared |
| REROLL_FORFEIT / RESOLVE_FORFEIT | host or failing seat | forfeit |
| SUBMIT_CLUE | current speaker | clue_circle |
| OPEN_VOTING | host | clue_circle |
| CAST_VOTE | alive, not voting for self | voting |
| GUESS_SECRET | impostor | last_stand |
| FLING_BOMB | holder | before fuse ends |
| CALL_CAP | alive, not the previous holder | after a pass |
| SUBMIT_HIVEMIND | alive | input |
| SUBMIT_BLUFF / VOTE_BLUFF | alive | write_bluff / vote_card |
| TAP_CROSSFIRE_TILE | alive, tile on own console | active |
| CLAIM_SPOKEN | active player only | jury |
| JURY_VERDICT | alive, not the active player | jury |
| GHOST_HECKLE | any seat | any, rate-limited |

- Errors are `{error: {code, message, retryable}, room?}` with stable codes: `400 INVALID_REQUEST`, `401 TOKEN_INVALID`, `403 NOT_ALLOWED`, `404 ROOM_NOT_FOUND`, `409 VERSION_CONFLICT / ROOM_FULL / ROOM_LOCKED`, `410 ROOM_EXPIRED`, `422 PHASE_MISMATCH / NOT_YOUR_TURN / ELIMINATED / INVALID_TARGET`, `426 UPGRADE_REQUIRED`, `429 RATE_LIMITED` (with `Retry-After`), `503 BUSY`. Today's silent `return {}` no-ops become `PHASE_MISMATCH`.
- Clients send `X-Olodo-Client: ios/1.3.0+45`. The minimum client version lives in the `GameMechanics` global so operators can raise it.
- Schemas are zod 4 in `src/shared/contract/`, with an OpenAPI 3.1 file generated in CI (`z.toJSONSchema`) for the mobile team.

**Engine changes.** Inject randomness (Web Crypto by default, seeded in tests) and the clock, so the engine runs anywhere and tests are repeatable; this removes `node:crypto`. Move ID and secret minting out of the engine and stop minting secrets for bots. At match start, snapshot the content and a shuffled deck into the room, which fixes the "every room gets the same secret word" bug. Give Fib & Flame options random IDs. Add `engineVersion` and `schemaVersion` to stored state. Target shape: `reduce(state, seat, action, ctx) → {state, events, rejection}`, plus `tick`, `nextDeadline` and `project(viewer)`. A lint rule bans `next`, `payload` and `node:*` imports in the engine folder.

## Content, CMS and admin

Payload stays the content system for prompts, stems, party packs and game settings. It moves onto our own Postgres with its own admin login, and secret answers never leave the server.

**Payload configuration after the move.**

- Payload's own `buildConfig` replaces `buildFigmaConfig`, with `@payloadcms/db-postgres`, the Lexical editor, and `@payloadcms/storage-vercel-blob` for media. All exist at 4.0.0-beta.11, the version in use (checked on npm 2026-11-27).
- IDs stay strings (`idType: 'uuid'`), so the generated types and stored IDs keep their shape.
- Use `db-postgres`, not `db-vercel-postgres`, which depends on the retired `@vercel/postgres`.
- Pin `payload` and every `@payloadcms/*` package to one exact beta and upgrade them together. Payload 4 is still in beta: the newest is beta.12, and the stable release line is 3.94.
- Drop what only existed for Figma: the MCP plugin and its OAuth route (`src/app/.well-known/oauth-protected-resource/`), GraphQL (no app code uses it), the Figma image loader, `.figma` scripts, `make-custom-code.tsx` and `FIGMA_*` variables. Today the `env` block in `next.config.ts` also sends some Figma IDs to the browser.

**Reads: public vs server-only.**

- `getPublicCatalog()` returns only what Pass & Play needs: active prompts, active stems and game settings.
- Party packs (with their secret words and true answers) load only on the server, in a `server-only` module used by the room engine.
- Audit logs leave the catalog entirely.
- Access rules: party packs, audit logs, rooms and admins are readable only by the matching roles. Prompts, stems, settings and media stay public, published versions only. One `hasRole()` helper replaces the eight copies of `isPayloadAdmin`.
- Caching stays `unstable_cache` with the existing tag-revalidation hooks; edits are rare. With drafts on, only publishes revalidate. The test: one unique published edit appears on a fresh production request.

**Admin and the Ops Studio.** Content editing moves into Payload's admin; the studio keeps only the live-operations tools.

| Job | Where | Why |
| --- | --- | --- |
| Create, edit, delete content; drafts, versions, CSV import | Payload admin (`/admin`) | It already enforces the schema, e.g. the stem density check. The studio's server actions disagree with the schema's limits and fake success for anonymous calls. |
| Live rooms, KPIs, stem lab, multi-phone simulator | `/studio`, server-side login and role check | A 1,765-line app with its own CSS would clash with the admin's styles. |

- Stopgap in phase 1: put today's Ops Studio behind `/studio` with a server-side login and role check.
- Roles: **admin** (users, deletes, everything), **editor** (content and media, can publish), **operator** (game settings, rooms, read the audit log).
- Admin login: Payload's own email and password with lockout after 5 attempts, password resets by email (Resend). Google or GitHub sign-in can come later.
- Audit log: written only by hooks, never by the API; deletes and role changes logged too; the actor stored as a user reference plus an email; a database trigger rejects updates and deletes.
- Versions with drafts (25 per document) on prompts, stems, packs and the game settings.

**Moving the content out of Figma.**

- A read-only export script writes `seed/*.json` for prompts, stems, packs and game settings. It skips rooms and admins, and archives audit logs separately. An idempotent seed script upserts it into any database (by `code` / `letters`), with `context: { disableRevalidate: true, skipAudit: true }`.
- **Do the export early:** Figma's database holds the only copy of the content, with no backup.
- The repo is public at `justjokinglabs-stack/olodoo` since 2026-12-05 (D-044), so seed files with secret answers must not be committed. P0.09 decides where they live.

## Hosting, environments and operations

The target is Vercel for the app, Neon for Postgres and Vercel Blob for media, at roughly $40–120 a month at launch before polling traffic. **We recommend moving at the start of phase 2, not phase 3.**

**Why move earlier.** Nobody can run the app locally today, because the database is Figma's. CI cannot build for the same reason. The only copy of the content sits in a beta platform with no backups. Roles and login built in phase 2 on top of Figma's sign-in would have to be rebuilt anyway. The phase 1 fixes are small and go out first, on Figma. The move itself is an estimated 3–5 developer-days, with content edits frozen in Figma during the cut-over.

**Environments.**

| Environment | Database | Media | Notes |
| --- | --- | --- | --- |
| Local | Docker `postgres:17`, migrated and seeded | Local disk | Needs a `!.env.example` exception in `.gitignore` |
| Preview (one per pull request) | Neon branch per git branch, created by the Neon–Vercel integration | Separate Blob store | Deployment Protection on, or preview `/admin` is public; clean up branches of closed PRs |
| Production | Neon main branch | Production Blob store | Rolling Release 10% → 50% → 100% |

- Migrations: Payload with `push: false` everywhere, and the build runs `payload migrate && pnpm build`, so a failed migration stops the deploy. Changes must be additive first and removals later: the old version keeps serving during a deploy, and an instant rollback does not roll back the schema.
- Secrets go in with `vercel env add` per environment, marked sensitive, with a different `PAYLOAD_SECRET` for production and preview. Variables: `DATABASE_URL` (+ unpooled), `PAYLOAD_SECRET`, `BLOB_READ_WRITE_TOKEN`, `RESEND_API_KEY`, `SENTRY_*`, `CRON_SECRET`.
- Project config lives in `vercel.ts` (`@vercel/config`): build command and Schedules.

**Security.**

- Vercel Firewall rate limits: room create and join 20/min per IP, actions 240/min per IP, admin login 5/min per IP, plus per-seat limits in code.
- BotID basic checks on room create and join; deep analysis only if abused. BotID inside the Capacitor apps is unproven, so plan App Attest and Play Integrity for phase 4.
- A static Content Security Policy in `headers()`, shipped report-only first: no framing, no plugins, connections only to our own origin, Sentry and Blob. Nonces would force the landing page to render dynamically. The admin needs its own policy. The Figma custom-HTML injector is removed, because it defeats a CSP.
- Also `nosniff`, a referrer policy, and a permissions policy that blocks the camera on the web (the apps scan QR codes natively).

**Monitoring and backups.**

- Sentry (`@sentry/nextjs`, plus `@payloadcms/plugin-sentry`) for browser, server and later app errors, with personal data off. Vercel Observability and `metric()` for room counts and latency.
- A `/api/health` route that checks the database, pinged by a free uptime monitor. Alerts on the Sentry error rate and Vercel spend.
- Neon point-in-time restore (the window defaults to 1 day; raise it to the Launch maximum of 7 days, 30 on Scale — see DECISIONS.md D-026), a nightly `pg_dump` stored outside Neon, a branch snapshot before each production migration, and one restore drill before launch.

**Cost per month at launch** (list prices; usage is a guess):

| Service | Estimate |
| --- | --- |
| Vercel Pro (1 seat, includes $20 usage credit) | $20–50 |
| Neon Launch | $15–30 |
| Vercel Blob | Under $1 |
| Firewall rate limiting | $1–5 |
| Sentry | $0–26 |
| Upstash Redis (only with WebSockets) | $0–10 |
| **Total** | **About $40–120** |

Polling traffic is the largest unknown on top of this; see the transport table above.

**CI/CD after the move.**

1. Every pull request runs install, typecheck and tests, then migrations against a Postgres service with a check that no schema change lacks a migration (`migrate:create --skip-empty` + `git diff --exit-code`), then a full `pnpm build`.
2. Vercel builds a preview per pull request on its own Neon branch. A Playwright smoke test (host, join, one action) runs against it.
3. Merging to `main` migrates production, builds, and rolls out gradually, gated on the Sentry error rate.

## Web frontend

One Next.js app, split into real routes, with the player screens written so a mobile build can reuse them unchanged.

**Code layout.** Keep one package and draw the boundaries with folders. A pnpm workspace is the alternative, but it buys little while only the server runs the engine, and Figma Make expects the app at the repo root. Each folder maps to a future package if that changes.

| Folder | Holds | Rule |
| --- | --- | --- |
| `src/shared/contract/` | Game types (`types.ts`, P2.12) and zod schemas for `/api/v1` | Used by server, web and mobile; imports only `src/shared` |
| `src/shared/game/` | The action rules and limits the engine and the screens share (P2.12), and Pass & Play rules as a pure reducer | No React, no browser APIs |
| `src/server/engine/` | `roomEngine.ts` | Server only |
| `src/server/rooms/` | Room storage (`roomStore.ts`) and the room service the routes call | Server only |
| `src/client/` | Player screens, the room hook, the platform layer | Imports only `src/client`, `src/shared` and packages other than Next.js, Payload, `pg` and `node:*`, so mobile can bundle them; `src/boundaries.test.ts` checks it |
| `mobile/` | Vite entry, Capacitor config, `ios/`, `android/` | Its own tsconfig sees only `shared` and `client` |

**Routes.** Today everything is one page with tabs. Production splits it:

| Route | Rendering | Purpose |
| --- | --- | --- |
| `/` | Static | Landing page; no catalog sent |
| `/play` | Static shell + client game | Pass & Play, with a public catalog subset (no secret words) |
| `/join/[code]` | Static shell | Name entry; the target of every QR code |
| `/room/[code]` | Static shell + live client | A player's phone during a Linked Party game |
| `/tv/[code]` | Static shell + live client | The TV view, opened by code; no public list of rooms |
| `/studio` | Dynamic, admin login required | The operator studio; the multi-phone simulator moves to `/studio/lab` |

**Client architecture.**

- One `useRoom(code)` hook hides the transport. It returns the room, a connection status (connecting, live, reconnecting, offline, room gone, removed) and a `send(action)` function. Polling now; a WebSocket transport later changes nothing above the hook.
- Polling never overlaps, pauses while the tab is hidden, backs off on errors, and ignores any reply older than the room version it already holds.
- No optimistic game state: rooms hold secret roles, and every action already returns the new room. Buttons show their own pending state.
- Pass & Play moves from React state into a pure reducer with a deadline-based timer (today's timer drifts), seeded randomness, Vitest tests, and saved state that survives a reload.
- No state library: `useReducer`, the hook and context are enough.
- A small platform layer (sound, haptics, keep-awake, share, storage, QR scan) is injected per build: browser APIs on the web, Capacitor plugins in the apps.

**Styling.**

- Move the colour tokens into Tailwind v4 `@theme` and add type, spacing and radius tokens. Rewrite each screen in Tailwind utilities when it is next touched; delete old CSS once nothing uses it.
- The studio's CSS (about 1,550 of the 4,350 lines) loads only on `/studio`. The simulator's CSS goes with the simulator.
- No phone bezel in production: full-screen with `dvh` units and safe-area insets on phones, a centred column on desktop.
- Accessibility: 12px minimum text, visible focus, reduced motion, real `<dialog>` elements, spoken phase changes, zoom allowed.

**PWA first.** In phase 2, add a web app manifest so the game installs to a home screen. Add an offline service worker for `/play` only if it is cheap. This tests full-screen and offline play before native work starts.

## Mobile apps

The Android and iOS apps are Capacitor 8 shells around a bundled build of the same player screens. They talk to the same `/api/v1` as the website.

**How the apps get their UI.** A small Vite single-page app in `mobile/` mounts the screens from `src/client/` and ships inside the app.

- Next.js static export cannot build this app: it does not support Server Actions or route handlers that read the request (bundled Next docs, `static-exports.md`).
- Loading the hosted website inside the app (Capacitor's `server.url`) is rejected. Capacitor's docs say it is not meant for production, it gives no offline play, and it is the clearest case of the "website wrapper" that Apple's guideline 4.2 rejects.

**Native features** (versions checked on npm, 2026-11-27):

| Need | Package |
| --- | --- |
| Core, iOS, Android | `@capacitor/core` 8.6.3 |
| Haptics (iOS has no browser vibration) | `@capacitor/haptics` 8.0.2 |
| Screen stays on during a game | `@capacitor-community/keep-awake` 8.0.1 (community plugin) |
| Scan a room QR code in the app | `@capacitor/barcode-scanner` 3.1.4 |
| Remember the room seat | `@capacitor/preferences`; room secrets are short-lived, so secure storage waits until there are accounts |
| Deep links, resume, back button | `@capacitor/app` |
| Status bar, splash screen, share sheet, network state | Official `@capacitor/*` plugins |

Capacitor 8 needs Node 22 or newer, Xcode 26 or newer, iOS 15 or newer, and Android minSdk 24 / targetSdk 36.

**Links and QR codes.**

- QR codes encode `https://<your domain>/join/ABCD`, a path instead of today's `?room=`.
- The site serves `/.well-known/apple-app-site-association` and `/.well-known/assetlinks.json`. A phone with the app installed opens the app; any other phone opens the website's join page.
- Today the code builds links and API calls from the page's own origin. That breaks inside the app, so both come from configured values (`PUBLIC_WEB_ORIGIN`, `API_BASE`), and the API allows the app's origins (`capacitor://localhost`, `https://localhost`) through CORS.

**Inside the apps.**

- Audio: one first-tap listener unlocks Web Audio. Today sounds fire from polling results and stay silent on iOS until a tap.
- Offline Pass & Play: a public catalog snapshot is bundled at build time, refreshed from `/api/v1/catalog` when online, and cached on the device.
- The app sends its version with every request. The API publishes a minimum client version and returns 426 to older apps, which then show an update screen. Store builds freeze their code, so `/api/v1` must stay backward-compatible.

**Release pipeline.** GitHub Actions: a macOS runner builds iOS and uploads to TestFlight with fastlane; an Ubuntu runner builds Android and uploads to Play internal testing. Ionic Appflow is the paid alternative. Version numbers follow the package version; build numbers are the CI run number.

**Store review.** The case against guideline 4.2 is native haptics, the in-app scanner, keep-awake, the native share sheet and fully offline Pass & Play. Approval is still the reviewer's call. The game's only alcohol mention is a safety rule ("Never pressure anyone to drink", `PlayerDeviceFrame.tsx`); check how the age-rating questionnaires treat it.

## How it gets built

The order follows the production roadmap with one change: the hosting move becomes the first step of phase 2 instead of phase 3. The detailed, ID'd task list is [PLAN.md](PLAN.md).

1. **Phase 1, on Figma Make.** Export the content to seed files, kept out of the public repo (P0.09).
2. Engine and API fixes: per-action rules (who, which phase, alive players only); compare-and-set writes and `clientActionId` replay; a saved heartbeat, room expiry; a shuffled deck per room, random Fib & Flame option IDs.
3. Lock down data: secrets out of the public catalog; party packs and audit logs server-only; tokens in the `Authorization` header; no public room list; TV viewer tokens; Ops Studio behind login at `/studio`.
4. **Phase 2 starts with the move:** Payload `buildConfig` on Neon with Blob and its own admin login; local development on Docker Postgres; a Vercel project with preview databases and migrations in the build.
5. Rooms move to the `live_rooms` table.
6. Shared code and the API: folder boundaries (`shared`, `server`, `client`); `/api/v1` with zod schemas; the `useRoom` hook with 304 polling.
7. Real routes; no bezel on phones; Tailwind tokens; accessibility fixes; a PWA manifest.
8. Pass & Play becomes a pure reducer; the Classic Deck gets finished.
9. Content editing moves to the Payload admin with drafts and roles; `/studio` keeps live operations only.
10. **Phase 3:** Firewall rate limits, BotID, CSP, Sentry, health checks, backups and a restore drill, a 100-room load test, privacy policy and terms, then public web launch.
11. **Phase 4:** the Vite build in `mobile/` and the Capacitor shells; native plugins, app links, the offline catalog; the release pipeline, then TestFlight and Play internal testing.
12. **When load demands it:** WebSockets on Vercel with Upstash pub/sub, behind the same `useRoom` hook.

## Things to prove before relying on them

- Figma applies a conditional update atomically: 20 parallel writes against a preview, exactly one wins.
- The content export script runs inside Figma Make.
- BotID works inside the Capacitor apps, or App Attest and Play Integrity replace it there.
- Scanning a room QR with the iOS camera opens the app through a universal link.
- The Content Security Policy the Payload admin needs.
- Host failover timing holds up on Nigerian mobile networks.
- The cost model's assumptions (CPU per poll, actions per room) against a real load test.
