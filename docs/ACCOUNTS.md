# Olodo Uprising — Accounts and Services

> Every external account or service needed to finish the project: what it is for, who holds it, when it is needed, what it costs and whether it exists yet.
> Decisions behind these choices are in [DECISIONS.md](DECISIONS.md). The work that needs each account is in [PLAN.md](PLAN.md) (by phase) and [CHECKLIST.md](CHECKLIST.md). Agent process rules are in [AGENT_RULES.md](AGENT_RULES.md).

> **Never store secrets in this file or anywhere in the repo.** No passwords, API keys, tokens, private keys, recovery codes or connection strings. This file lists env var **names** and where each value is kept, never the value.

**Agents never create accounts, start trials, generate keys or enter payment details.** Every "Human steps" list below is for the user. An agent may prepare instructions and, once the user has created the account and stored the value, reference the env var by name in code ([AGENT_RULES.md](AGENT_RULES.md) sections 9 and 10).

**Owner email** below means `anesumupesa@gmail.com`, the project owner's Google account and the commit author (D-002). Once the production domain exists (D-029), use role addresses on it (for example `support@`, `privacy@`, `dev@`) for public contact fields, and keep the owner email as the account login or recovery address.

**Lab services account:** the user said on 2026-12-05 that cloud services for this project use `justjokinglabs@gmail.com` only (D-039). Sign in to Neon, and later Vercel and the rest, with that account; git commits still use the owner email.

Prices are list prices in USD, excluding tax, checked on **2026-11-27** unless a different date is given. Items marked **UNVERIFIED** could not be confirmed from an official source; check them before relying on them.

## Summary

| Account | Purpose | Needed by | Owner | Cost | Status |
| --- | --- | --- | --- | --- | --- |
| GitHub `justjokinglabs-stack` | Owns the public repo `justjokinglabs-stack/olodoo` (`origin`, D-044); CI; mobile release secrets | Now | The user (lab account) | Free plan; Actions on standard runners is free for public repos | Exists |
| GitHub `Mupesa` | Owns the old private repo `Mupesa/Olodo` (remote `mupesa`, no longer pushed to, D-044) | Not needed | The user (GitHub user `Mupesa`) | Free plan | Exists |
| GitHub `anesumupesa-beep` | The machine's default `gh` login | Not needed | The user | Free | Exists (no push access; do not use for this repo) |
| Figma (Make) | Hosts the app today; owns the Make file and the only copy of the content database | Now, until the hosting move (D-007) | Owner email | Existing plan (not checked) | Exists |
| Password manager | Holds account logins, 2FA recovery codes, signing keys | Phase 1 (before any new account) | The user | Not checked | To choose |
| Vercel (Pro team) | Hosting, Blob, Firewall, Schedules, previews | Phase 2 start (D-007) | The user; sign in with GitHub `justjokinglabs-stack`; billing to owner email | $20/month platform fee (1 deploying seat, $20 usage credit) | To create (after D-007 is approved) |
| Neon Postgres | Payload content and `live_rooms`; a branch per preview | Phase 2 start | Through Vercel (no separate login) | Launch: usage-based, no minimum | Created 2026-12-05 (direct account, Free plan; see below) |
| Vercel Blob | Media uploads | Phase 2 start | Inside the Vercel team | Usage-based; under $1/month expected | To create |
| Domain registrar + DNS | Production URL, QR codes, app links, email | Phase 2 (before Resend); no domain chosen yet (D-029) | Owner email | Varies by name; one free first-year domain with paid Vercel Pro on eligible TLDs | To create |
| Resend | Admin password-reset email (D-014) | Phase 2 | Owner email | Free: 3,000 emails/month | To create |
| Sentry | Error monitoring for web, server, later apps | Phase 3 | Owner email | Developer $0 (1 user); Team $26/month yearly or $29 monthly | To create |
| Uptime monitor (UptimeRobot) | Pings `/api/health` | Phase 3 | Owner email | Free: 50 monitors, 5-minute checks | To create |
| Support / privacy mailboxes | Contact addresses for stores, privacy policy, Apple org enrollment | Phase 3 | The user, on the production domain | Depends on provider (not checked) | To create |
| D-U-N-S number | Organization identity for Apple and Google | Phase 4 prep; only if D-028 = organization | The legal entity | Free | To request (if organization) |
| Apple Developer Program | iOS builds, TestFlight, App Store | Phase 4 (enroll during phase 3) | The user (individual) or the company (organization) | $99 per membership year | To create |
| App Store Connect API key | CI uploads to TestFlight | Phase 4 | Created by the Apple Account Holder or Admin | Included | To create |
| Google Play Console | Android releases | Phase 4 (register during phase 3) | The user (personal) or the company (organization) | $25 one-time | To create |
| Google Cloud service account | CI uploads to Play | Phase 4 | In the Play-linked Google Cloud project | Not checked | To create |
| Upstash Redis | Pub/sub for WebSockets | Scale step only (D-010) | Through Vercel or owner email | Free: 500K commands/month; then $0.20 per 100K | Not needed yet |
| Analytics (optional) | Page and funnel stats | Phase 3, optional | Inside the Vercel team | Hobby 50K events/month; Pro on-demand; Plus add-on $10/month | Optional |
| Ionic Appflow | Hosted mobile builds | Not needed (D-027) | — | — | Do not create |

## Where secrets go

| Kind of secret | Where it lives | Names (examples) |
| --- | --- | --- |
| App runtime secrets on Figma Make (now) | Figma Make's environment-variable card flow. Payload/Figma platform variables are platform-owned: never read, copy or replace them. | Platform-owned; no app secrets yet |
| App runtime secrets after the move | Vercel project env vars, per environment (Production, Preview, Development), marked **Sensitive**, added with `vercel env add` or the dashboard. Use a different `PAYLOAD_SECRET` for Production and Preview. | `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `PAYLOAD_SECRET`, `BLOB_READ_WRITE_TOKEN`, `RESEND_API_KEY`, `SENTRY_AUTH_TOKEN`, `CRON_SECRET` |
| CI and release secrets | GitHub Actions secrets on `justjokinglabs-stack/olodoo` (Settings, Secrets and variables, Actions) | `APP_STORE_CONNECT_API_KEY_ID`, `APP_STORE_CONNECT_API_ISSUER_ID`, `APP_STORE_CONNECT_API_KEY_P8`, `PLAY_SERVICE_ACCOUNT_JSON`, `ANDROID_UPLOAD_KEYSTORE_BASE64`, `ANDROID_UPLOAD_KEYSTORE_PASSWORD`, `ANDROID_UPLOAD_KEY_ALIAS`, `ANDROID_UPLOAD_KEY_PASSWORD`, `SENTRY_AUTH_TOKEN` |
| Things only a human needs | The password manager | Account passwords, 2FA recovery codes, the Android upload keystore file and its passwords, a backup of the App Store Connect `.p8` key |
| Local development | A git-ignored `.env` file. Commit only `.env.example` with names and no values (needs a `!.env.example` exception in `.gitignore`). | Same names as Vercel |

- Public, non-secret values (for example `NEXT_PUBLIC_SENTRY_DSN`, `PUBLIC_WEB_ORIGIN`) may be plain env vars, but never put a secret in a `NEXT_PUBLIC_*` variable.
- The mobile secret names above are **proposed**. The phase 4 tasks in [PLAN.md](PLAN.md) set the final names; update this table when they do.

---

## GitHub `justjokinglabs-stack`

- **For:** Owns `github.com/justjokinglabs-stack/olodoo` (public, D-044), the `origin` remote since 2026-12-05. Runs CI (`.github/workflows/ci.yml`). Will hold the mobile release secrets and authorize the Vercel GitHub integration.
- **Status:** Exists. Signed in to `gh` on this machine with the `workflow` scope (2026-12-05).
- **Credentials:** Pushing from this machine uses a repo-local credential helper that reads the `justjokinglabs-stack` token from `gh` (D-044). The token is never written anywhere. For `gh` commands on this repo, that account must be active or set `GH_TOKEN` from `gh auth token --user justjokinglabs-stack` in the same command.
- **Gotchas:** The repo is public: never commit secrets or the content export with its secret answers (P0.09). Commit author emails are public.

## GitHub `Mupesa`

- **Since 2026-12-05:** replaced by `justjokinglabs-stack/olodoo` (D-044). Kept as the remote `mupesa`; not pushed to. The rest of this section is history.
- **For:** Owns `github.com/Mupesa/Olodo` (private since 2026-11-27, D-002). Runs CI (`.github/workflows/ci.yml`). Will hold the mobile release secrets and authorize the Vercel GitHub integration.
- **Plan:** GitHub Free. Private repos get a monthly Actions allowance of $12; Linux 2-core minutes cost $0.006, macOS minutes $0.062, about ten times more ([GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions), checked 2026-11-27).
- **Status:** Exists.
- **Human steps:** Keep 2FA on. In phase 2, install the Vercel GitHub app for `Mupesa/Olodo` only. In phase 4, add the release secrets and set an Actions spending limit or budget.
- **Credentials:** Pushing from this machine uses a repo-local credential helper that reads the `Mupesa` token from `gh` (D-002). The token is never written anywhere.
- **Gotchas:** iOS builds on macOS runners use the allowance fast. Keep the repo private while seed files hold secret answers (D-024).

## GitHub `anesumupesa-beep`

- **For:** Nothing in this project. It is the machine's active `gh` login and has no access to `Mupesa/Olodo`.
- **Status:** Exists.
- **Human steps:** None. Do not give it access unless the user decides to.
- **Gotchas:** `gh` commands run as this account by default. Agents push only through the repo-local helper (D-002) and only when the user asks.

## Figma (Make)

- **For:** Hosts the app and the Payload admin today. Holds the Figma Make file, the platform-managed database with the **only copy of the content** (no backup), file storage, and the current env var store.
- **Plan:** The user's existing plan. Price not checked (UNVERIFIED).
- **Owner:** Owner email.
- **Status:** Exists.
- **Human steps:** Keep it until the content export is verified (D-024) and the cut-over is done (D-007). After that, the user decides whether to keep it read-only or cancel.
- **Gotchas:** Content edits freeze in Figma during the cut-over. Cancelling before the export is verified loses the content.

## Password manager

- **For:** Every login, 2FA recovery code and signing key a human must keep. Several of these cannot be recovered if lost (the App Store Connect `.p8` key downloads once; a lost Android upload key needs a reset through Google).
- **Plan:** Any reputable manager with a shared vault if a second person joins. Products and prices not checked (UNVERIFIED).
- **Owner:** The user.
- **Status:** To choose. Do this before creating any new account.
- **Credentials stored:** Logins and recovery codes for every account here, the Android upload keystore and its passwords, a `.p8` backup.

## Vercel (Pro team)

- **For:** Hosting the Next.js app, preview deployments per pull request, Vercel Blob, Firewall rate limits, BotID, Schedules (cron), Observability (D-007, D-025, D-026).
- **Plan:** **Pro.** Hobby is not suitable for a public game launch: Vercel's terms limit Hobby to "personal or non-commercial use" and do not define commercial use ([Terms of Service](https://vercel.com/legal/terms), section 4, last updated 2026-10-19, checked 2026-11-27). Pro costs a $20/month platform fee that includes 1 deploying seat and $20 of monthly usage credit; each extra deploying seat is $20/month; Viewer seats are free ([Pro plan docs](https://vercel.com/docs/plans/pro-plan), last updated 2026-09-15, checked 2026-11-27).
- **Owner:** The user. Sign in with GitHub `justjokinglabs-stack` so the Git integration can see the repo; billing email = owner email.
- **Status:** To create, after the user approves D-007.
- **Human steps:**
  1. Create a Vercel account and a Pro team (enter the card; agents never do this).
  2. Import `justjokinglabs-stack/olodoo`; grant the GitHub app access to that repo only.
  3. Turn **off** "Automatically add private repository committers as Developers" (Settings, Members), or each new commit author becomes a $20/month seat ([Pro plan docs](https://vercel.com/docs/plans/pro-plan)).
  4. Set a spend alert lower than the default $200 (Settings, Billing, Spend Management).
  5. Turn on Deployment Protection (Vercel Authentication) for previews, or preview `/admin` pages are public. Password Protection is a $20/month add-on and is not needed.
- **Credentials:** None to copy by hand. The Neon and Blob integrations inject their env vars. Generate `PAYLOAD_SECRET` and `CRON_SECRET` as random values and add them as Sensitive env vars (Production and Preview get different values).
- **Gotchas:** A paid Pro team can claim one free first-year domain on `.agency`, `.app`, `.co`, `.company`, `.dev`, `.digital`, `.info`, `.live`, `.online`, `.pro`, `.site`, `.space`, `.store`, `.studio`, `.tech` or `.website`; not during a Pro trial; renews at the standard rate ([Pro plan docs](https://vercel.com/docs/plans/pro-plan)). Runtime logs are kept 1 day on Pro ([Hobby plan docs](https://vercel.com/docs/plans/hobby), last updated 2026-11-12).

## Neon Postgres

**Status (2026-12-05):** created directly on Neon, not through the Vercel Marketplace (D-039).
- Account `justjokinglabs@gmail.com`, org `org-billowing-heart-50175972` ("Anesu", Free plan).
- Project "Olodo Uprising Game And Admin Studio", id `holy-union-59247842`, region AWS US East (N. Virginia) `aws-us-east-1`, Postgres 18, default branch `main`, database `neondb`.
- Linked with `neon init --no-config` (CLI profile `olodo`). Branches: `main` (production; its credentials are kept in the git-ignored `.env.neon`) and `dev` (`br-orange-cloud-bb21ycdw`, local development, created 2026-12-05). The git-ignored `.neon` file pins the `dev` branch, so `.env.local` holds the `dev` branch's `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `NEON_BRANCH`, `NEON_BRANCH_ID` and `NEON_FUNCTION_HOST_SUFFIX`, plus a local-only `PAYLOAD_SECRET`. Refresh with `neon env pull --profile olodo --file .env.local`; never pull `main` into a local env file.
- Nothing reads these yet: `src/payload.config.ts` still uses `buildFigmaConfig()` until P2.02.
- Gaps: the Free plan keeps only 6 hours of restore history, short of D-026; upgrade to Launch before real data lands. Vercel functions should run in `iad1` (Washington, D.C.) to sit next to `aws-us-east-1`.
- Console: https://console.neon.tech/app/projects/holy-union-59247842/

The comparison below was written before the account existed.


- **For:** The Payload database (content, admins, audit log) and the `live_rooms` table (D-009, D-023). A database branch per preview deployment.

**Choice: through the Vercel Marketplace (recommended, matches ARCHITECTURE) or a direct Neon account.**

| | Vercel Marketplace ("Vercel-managed") | Direct ("Neon-managed") |
| --- | --- | --- |
| Billing | Inside Vercel; the Neon account is created automatically | Neon bills you; needs an existing Neon account |
| Preview branches | One Neon branch `preview/<git-branch>` per Git branch with a preview deployment | Supported |
| Branch cleanup | When Vercel removes the deployments; Vercel keeps previews 6 months by default, so branches can linger | When the Git branch is deleted |
| Leaving later | A project cannot be transferred out of a Vercel-managed organization; copy the data (`pg_dump`/`pg_restore`) to a new project | Not applicable |

Sources: [Neon and Vercel overview](https://neon.com/docs/guides/vercel-overview) and [Vercel-managed integration](https://neon.com/docs/guides/vercel-managed-integration), both last updated 2026-11-18, checked 2026-11-27. Whether Marketplace prices equal direct Neon prices is not stated (UNVERIFIED).
- **Plan:** **Launch.** Usage-based with no monthly minimum: $0.106 per compute-unit hour, $0.35 per GB-month storage, instant-restore history $0.20 per GB-month. Restore window: Free 6 hours; Launch defaults to **1 day**, configurable up to 7 days; Scale up to 30 days ([Neon pricing](https://neon.com/pricing) and [Neon plans](https://neon.com/docs/introduction/plans), last updated 2026-11-24, checked 2026-11-27). ARCHITECTURE estimates $15–30/month at launch (a usage guess).
- **Owner:** Through Vercel; no separate login with the Marketplace route.
- **Status:** To create, in phase 2 after the Vercel team exists.
- **Human steps:** Vercel dashboard, Storage (or Marketplace), add Neon on the Launch plan, connect it to the project for Production and Preview. Then **raise the history window to 7 days** (D-026).
- **Credentials:** Injected into the Vercel project: `DATABASE_URL` (pooled), `DATABASE_URL_UNPOOLED` (direct; use for migrations), `PGHOST`, `PGHOST_UNPOOLED`, `PGUSER`, `PGDATABASE`, `PGPASSWORD`, legacy `POSTGRES_*`, `NEON_PROJECT_ID`. Preview branch credentials are injected at deploy time and do not show in the env var settings.
- **Gotchas:** Preview computes count toward the concurrent compute limit. Clean up preview branches of closed pull requests. Keep a nightly `pg_dump` outside Neon (D-026).

## Vercel Blob

- **For:** Payload media uploads served from the CDN (`@payloadcms/storage-vercel-blob`, D-023).
- **Plan:** Part of the Vercel team; available on all plans. On Pro it is usage-based (the docs' example uses $0.023 per GB-month storage, $0.40 per 1M simple and $5.00 per 1M advanced operations; prices are regional). Hobby includes 1 GB storage, 10,000 simple and 2,000 advanced operations and 10 GB transfer ([Blob pricing](https://vercel.com/docs/vercel-blob/usage-and-pricing), last updated 2026-09-23, checked 2026-11-27). Expected cost: under $1/month.
- **Owner:** Inside the Vercel team.
- **Status:** To create in phase 2.
- **Human steps:** Create two stores, one for Production and one for Preview (ARCHITECTURE "Environments"), and connect each to the project for its environment.
- **Credentials:** `BLOB_READ_WRITE_TOKEN` per environment, added when a store is connected to the project (not re-checked; confirm in the dashboard).
- **Gotchas:** Browsing the store in the dashboard counts as billable advanced operations.

## Domain registrar and DNS

- **For:** The production URL, `/api/v1`, QR codes (`https://<domain>/join/ABCD`), universal links / app links (`/.well-known/apple-app-site-association`, `/.well-known/assetlinks.json`), the Resend sending subdomain, support and privacy addresses, and the website Apple and Google require for organization accounts (D-019, D-029).
- **Plan:** No domain chosen yet (D-029 is Proposed). Two simple options:
  - **Vercel Domains:** a paid Pro team gets one free first-year domain on the TLDs listed under Vercel above; DNS stays in Vercel ([Pro plan docs](https://vercel.com/docs/plans/pro-plan)).
  - **Cloudflare Registrar:** Cloudflare says it charges the registry's price with no markup on registration or renewal, with free WHOIS redaction and DNSSEC ([Cloudflare Registrar docs](https://developers.cloudflare.com/registrar), checked 2026-11-27; vendor's own claim).
  - Prices per name were not checked (UNVERIFIED).
- **Owner:** Owner email (registrar account). Turn on auto-renew and the registrar lock.
- **Status:** To create.
- **Human steps:** Choose the name (D-029), buy it, point it at Vercel, then add Resend's DNS records.
- **Credentials:** The registrar login (password manager). No app secrets.
- **Gotchas:** Pick it before any QR code is printed or shared: changing it later breaks printed codes and installed apps' links. An organization Apple enrollment needs a working public website on this domain and a work email on it.

## Resend

- **For:** Payload admin password-reset emails (D-014); later any other transactional email.
- **Plan:** Free: 100 emails/day, 3,000/month, 3 domains, 30-day log retention. Paid starts at Pro, $20/month for 50,000 emails ([Resend pricing](https://resend.com/pricing), checked 2026-11-27). Free is enough for admin resets.
- **Owner:** Owner email.
- **Status:** To create in phase 2; sending from our own address is blocked by the domain. The code is ready (P2.09): `@payloadcms/email-resend` 4.0.0-beta.11 is installed and used whenever `RESEND_API_KEY` is set.
- **Human steps:**
  1. Create the account.
  2. Add a sending subdomain (Resend recommends a subdomain such as `notifications.<domain>` rather than the root).
  3. Add the DKIM and SPF records Resend generates (TXT, and MX or CNAME) at the DNS host. Verification often completes within 15 minutes but can take up to 72 hours ([Resend: add a domain](https://resend.com/docs/add-a-domain), checked 2026-11-27).
  4. Create a sending-only API key.
- **Credentials:** `RESEND_API_KEY` (Vercel, Sensitive) and `EMAIL_FROM`, the sender address (not a secret). Locally, both go in the git-ignored env file.
- **Gotchas:** Resend requires a verified domain you own to send ([Resend domains](https://resend.com/docs/dashboard/domains/introduction)). Before that, its shared `onboarding@resend.dev` sender should reach only the account's own address, which is enough for the P2.09 reset-email test (not checked). Add DMARC after verification for better delivery. The Payload adapter exists at the pinned beta (checked 2026-12-05).

## Sentry

- **For:** Errors from the browser, server and (later) the apps, with personal data off (D-026).
- **Plan:** Developer $0: 1 user, 5,000 errors, 30-day lookback. Team: $26/month billed yearly or $29 monthly, unlimited users, 50,000 errors, up to 90-day lookback ([Sentry pricing](https://sentry.io/pricing/), checked 2026-11-27). Start on Developer; move to Team when a second person needs access.
- **Owner:** Owner email.
- **Status:** To create in phase 3.
- **Human steps:** Create an organization and one project for the Next.js app (one per mobile app later). Create an auth token for source-map uploads.
- **Credentials:** `SENTRY_AUTH_TOKEN` (secret: Vercel and GitHub Actions). `NEXT_PUBLIC_SENTRY_DSN` or `SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT` are not secret.
- **Gotchas:** Keep `sendDefaultPii` off. Add the Sentry ingest host to the CSP `connect-src` (D-025).

## Uptime monitor (UptimeRobot)

- **For:** Pings `/api/health` and alerts when the site or database is down (D-026).
- **Plan:** Free: 50 monitors at a 5-minute interval, allowed for personal and commercial projects, no card needed ([UptimeRobot pricing](https://uptimerobot.com/pricing/), checked 2026-11-27). Any similar free monitor is fine.
- **Owner:** Owner email; alerts to the owner's email or phone.
- **Status:** To create in phase 3, once `/api/health` exists.
- **Credentials:** None needed by the app.

## Support and privacy mailboxes (optional until phase 3)

- **For:** The support and privacy contacts on the privacy policy and store listings, and a work email on the domain for an organization Apple enrollment.
- **Plan:** A mailbox provider or simple forwarding on the domain. Options and prices not checked (UNVERIFIED).
- **Owner:** The user, on the production domain.
- **Status:** To create in phase 3.
- **Gotchas:** Store listings show the developer email publicly; use a role address, not the owner email.

## Dun & Bradstreet D-U-N-S number (organization accounts only)

- **For:** Apple and Google use it to verify an organization's identity and address (D-028).
- **Plan:** Free in most places; beware third-party services that charge for it ([Apple enrollment support](https://developer.apple.com/support/enrollment/); [Google: choose an account type](https://support.google.com/googleplay/android-developer/answer/13634885), checked 2026-11-27).
- **Owner:** The legal entity.
- **Status:** To request, only if D-028 chooses organization.
- **Lead time:** Apple: allow up to 5 business days for D&B to issue the number, then up to 2 business days before Apple can see it ([Apple D-U-N-S help](https://developer.apple.com/help/account/membership/D-U-N-S/), checked 2026-11-27). Google says the D-U-N-S process can take up to 30 days ([Google: required account information](https://support.google.com/googleplay/android-developer/answer/13628312), checked 2026-11-27). Request it as soon as the company exists.
- **Gotchas:** The organization name and address must match the D&B record exactly in both stores.

## Apple Developer Program

- **For:** Signing iOS builds, TestFlight and the App Store (phase 4).
- **Plan:** $99 per membership year; local prices may vary; fee waivers exist for some nonprofits, schools and government bodies ([Apple: enroll](https://developer.apple.com/programs/enroll/), checked 2026-11-27).
- **Owner:** Individual: the user's own Apple Account. Organization: an Apple Account using a work email on the organization's domain, held by someone with legal authority to bind the company.
- **Status:** To create. Enroll during phase 3 because of lead time.
- **Human steps:**
  1. Turn on two-factor authentication for the Apple Account.
  2. Use the exact legal first and last name; aliases or company names in the name fields delay approval. P.O. boxes are not accepted as the address.
  3. Individual: accept the agreement and pay during enrollment. Organization: give the legal entity name and D-U-N-S number; Apple verifies first (it may ask for notarized documents or a reference), then emails the payment step ([Apple enrollment support](https://developer.apple.com/support/enrollment/)).
  4. Before the first submission, declare EU trader status in App Store Connect. Apple asks every developer to declare it, even without EU distribution. Traders must give an address (individuals may use a P.O. box here), a phone number and an email, which appear on EU product pages ([Apple: EU DSA trader requirements](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements), checked 2026-11-27).
- **Credentials:** The Apple Account login and recovery (password manager). The Team ID is not secret. Certificates and profiles are handled by the release pipeline (D-027; method still open).
- **Lead time:** Apple publishes no processing time; it says to contact support if no confirmation arrives within 24 hours of purchase. Developer forum reports range from days to weeks for individuals and weeks to months for organizations (for example [this Apple Developer Forums thread](https://developer.apple.com/forums/thread/855534), checked 2026-11-27). **UNVERIFIED:** plan for at least 2 weeks (individual) or 4–6 weeks (organization).
- **Gotchas:** The seller name on the App Store is the individual's legal name or the organization's legal entity name. Organizations cannot use trade names or DBAs. Apple's individual-to-organization conversion is by request to Apple (third-party sources only, UNVERIFIED).

## App Store Connect API key (for CI)

- **For:** fastlane in GitHub Actions uploads iOS builds to TestFlight without a person's password (D-027).
- **Plan:** Included with the Developer Program.
- **Owner:** Created by the Account Holder or an Admin.
- **Status:** To create in phase 4.
- **Human steps:** The Account Holder first requests API access in App Store Connect (Users and Access, Integrations); Apple reviews requests case by case. Then the Account Holder or an Admin generates a **Team key** with the least role that can upload builds ([Apple: App Store Connect API](https://developer.apple.com/help/app-store-connect/get-started/app-store-connect-api/), checked 2026-11-27). fastlane recommends a Team key because individual keys cannot use provisioning ([fastlane: App Store Connect API](https://docs.fastlane.tools/app-store-connect-api/), checked 2026-11-27).
- **Credentials:** Key ID, Issuer ID and the `.p8` private key. Store as GitHub Actions secrets `APP_STORE_CONNECT_API_KEY_ID`, `APP_STORE_CONNECT_API_ISSUER_ID`, `APP_STORE_CONNECT_API_KEY_P8` (base64 of the `.p8`; proposed names), plus a backup of the `.p8` in the password manager.
- **Gotchas:** The `.p8` file downloads only once. If it is lost, revoke the key and create a new one.

## Google Play Console

- **For:** Android internal testing, closed testing and production releases (phase 4).
- **Plan:** One-time US$25 registration fee. Prepaid cards are not accepted ([Google: register a developer account](https://support.google.com/googleplay/android-developer/answer/6112435), checked 2026-11-27). Payment method verification can take up to 5 days ([Google: required account information](https://support.google.com/googleplay/android-developer/answer/13628312)).
- **Owner:** Personal: the user's Google account (owner email). Organization: the company's account, with public developer contact details on the domain.
- **Status:** To create. Register during phase 3 because of lead time.
- **Human steps:**
  1. Choose the account type (D-028). Personal suits individuals; organization is for businesses and needs a D-U-N-S number ([Google: choose an account type](https://support.google.com/googleplay/android-developer/answer/13634885)).
  2. Personal: legal name and address come from the Google payments profile; verify contact email, phone and developer email by one-time code; verify access to an Android device with the Play Console mobile app before publishing ([6112435](https://support.google.com/googleplay/android-developer/answer/6112435), [13628312](https://support.google.com/googleplay/android-developer/answer/13628312)). The public profile shows developer name, legal name, country and developer email.
  3. Organization: D-U-N-S, organization name, address, phone, website and contact name; contact and developer email and phone are verified by one-time code. The public profile shows legal name, D-U-N-S, legal address, developer email and phone.
  4. **Personal accounts created after 13 November 2023:** before applying for production access, run a closed test with **at least 12 testers opted in continuously for the preceding 14 days** ([Google: app testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465), checked 2026-11-27). Line up 12 real testers (friends who will play) before phase 4 builds exist.
  5. Register the app's package name in Play Console for Android developer verification. Google says Play registers 99% of apps automatically; protections started on 30 September 2026 in Brazil, Indonesia, Singapore and Thailand and expand globally in 2027 ([Android developer verification](https://developer.android.com/developer-verification), checked 2026-11-27).
- **Credentials:** The Google account login (password manager). The Android **upload key** keystore, made by a human during phase 4 setup: keep the file and passwords in the password manager and in GitHub Actions secrets `ANDROID_UPLOAD_KEYSTORE_BASE64`, `ANDROID_UPLOAD_KEYSTORE_PASSWORD`, `ANDROID_UPLOAD_KEY_ALIAS`, `ANDROID_UPLOAD_KEY_PASSWORD` (proposed names).
- **Gotchas:** A personal account can later convert to organization in Play Console (verified website, organizational payments profile with D-U-N-S, fully verified account; wait 72 hours before submitting new apps). It is one-way: an organization cannot go back to personal ([Google: change account type](https://support.google.com/googleplay/android-developer/answer/16260648), checked 2026-11-27). Google holds the app signing key through Play App Signing and we hold only the upload key (not re-checked).

## Google Cloud service account (Play uploads from CI)

- **For:** fastlane `supply` in GitHub Actions uploads Android builds to Play internal testing (D-027).
- **Plan:** A service account in the Google Cloud project linked to the Play Console. Cost not checked (UNVERIFIED; not expected to cost anything).
- **Owner:** The Play Console owner.
- **Status:** To create in phase 4.
- **Human steps** ([fastlane Android setup](https://docs.fastlane.tools/getting-started/android/setup/), checked 2026-11-27):
  1. Enable the Google Play Developer API in the linked Google Cloud project.
  2. Create a service account.
  3. Prefer **Workload Identity Federation** for GitHub Actions (no long-lived key). Otherwise create a JSON key.
  4. In Play Console, Users and permissions, invite the service account's email and grant only release permissions; leave "release to production" off until production releases are automated.
- **Credentials:** With Workload Identity Federation: no secret, only the provider and service account names. With a JSON key: GitHub Actions secret `PLAY_SERVICE_ACCOUNT_JSON` (proposed name).

## Upstash Redis (scale step only)

- **For:** Pub/sub between Vercel instances once rooms move to WebSockets (D-010). Not needed at launch.
- **Plan:** Free: 500K commands/month and 250 MB. Pay as you go: $0.20 per 100K commands, $0.25 per GB storage. Fixed plans from $10/month ([Upstash Redis pricing](https://upstash.com/pricing/redis), checked 2026-11-27).
- **Owner:** Through the Vercel Marketplace (billing in Vercel) or a direct account with the owner email. Marketplace availability not re-checked (UNVERIFIED).
- **Status:** Not needed yet. Create only when a D-010 trigger is hit.
- **Credentials:** The REST URL and token, as Vercel env vars. The exact names depend on the integration; record them here when created.

## Analytics (optional)

- **For:** Visits and funnel numbers (landing, join, first game).
- **Plan:** Vercel Web Analytics: Hobby includes 50,000 events/month; Pro bills events on demand; Web Analytics Plus is a $10/month add-on ([Hobby plan docs](https://vercel.com/docs/plans/hobby), [Pro plan docs](https://vercel.com/docs/plans/pro-plan), checked 2026-11-27).
- **Status:** Optional; decide before the privacy policy (phase 3, G-020).
- **Gotchas:** Whatever is collected must be listed in the privacy policy and the store privacy forms.

## Not needed

- **Ionic Appflow:** replaced by GitHub Actions + fastlane (D-027). Ionic stopped selling new subscriptions in February 2025 and says Appflow ends on 31 December 2027. Ionic's support article ([ionic.zendesk.com, article 29907381079831](https://ionic.zendesk.com/hc/en-us/articles/29907381079831)) blocked automated reading; this comes from search results quoting it (checked 2026-11-27, partly UNVERIFIED).
- **Ably / Pusher:** per-user pricing fits one-off party guests poorly (ARCHITECTURE "Transport").
- **Supabase, Cloudflare Workers:** alternatives only, not chosen (ARCHITECTURE "Tech stack").

---

## Individual or organization developer accounts

This choice is D-028 (Proposed). It affects the publisher name, whether a D-U-N-S number is needed, and Google Play's testing rule.

| | Individual / personal | Organization |
| --- | --- | --- |
| App Store seller name | The user's legal name | The company's legal entity name |
| Play public profile | Developer name, legal name, country, developer email | Legal name, D-U-N-S, legal address, developer email and phone |
| Needs a legal entity | No | Yes; no trade names, DBAs or branches (Apple) |
| D-U-N-S | No | Yes, free; up to 5 + 2 business days (Apple), up to 30 days (Google) |
| Website and domain email | No | Apple: a working public website and a work email on its domain. Google: a website |
| Play closed-testing rule | 12 testers, 14 continuous days, for accounts created after 13 Nov 2023 | Stated for personal accounts only |
| Approval speed | Usually faster | Slower; may need notarized documents (Apple) |
| Switching later | Play: personal to organization in Play Console (one-way). Apple: by request (UNVERIFIED) | Play: cannot go back to personal |
| EU trader contact shown (Apple) | Address or P.O. box, phone, email | D-U-N-S address, phone, email |

Sources: the Apple and Google pages cited in the sections above, checked 2026-11-27.

**Recommendation:** organization on both stores if a company exists or will be registered before phase 4 (company name in the stores, no personal address shown, no 12-tester wait). Otherwise individual on both, and recruit the 12 Play testers early. Decide before phase 3 ends: the organization path's D-U-N-S and verification can take a month or more.

## Recommended order to create

0. **Decisions first (no accounts):** D-007 (host and timing), D-028 (individual or organization), D-029 (domain name).
1. **Phase 1, on Figma (now):** no new service accounts. Set up the password manager and move existing logins and recovery codes into it. If D-028 is organization: register the company if needed and request the D-U-N-S number now (longest lead time).
2. **Phase 2 start, the hosting move:** Vercel Pro team, then Neon through the Marketplace, then the two Blob stores, then the domain and DNS, then Resend with the domain verified. The move cannot start without Vercel, Neon and Blob; admin password resets (D-014) cannot ship without the domain and Resend.
3. **Phase 3, hardening and public web launch:** Sentry, the uptime monitor, support and privacy mailboxes, optional analytics. Mid-phase 3, start the Apple Developer enrollment and the Google Play registration so they are approved before phase 4.
4. **Phase 4, mobile apps:** the App Store Connect API key, the Google Cloud service account, the Android upload keystore, then the GitHub Actions secrets. Then TestFlight and Play internal testing; with a personal Play account, the 12-tester, 14-day closed test before the production application.
5. **Scale step:** Upstash Redis, only when a D-010 trigger is hit.

| Phase | Blocked until these exist |
| --- | --- |
| Phase 1 | Nothing new (GitHub `Mupesa` and Figma exist) |
| Phase 2 | Vercel Pro, Neon, Vercel Blob, password manager; the domain and Resend for admin password resets |
| Phase 3 (public launch) | Sentry, uptime monitor, the domain, support/privacy contact addresses |
| Phase 4 (store releases) | Apple Developer Program, App Store Connect API key, Google Play Console, Google Cloud service account; D-U-N-S if organization |
| Scale step | Upstash Redis |

## Not verified

These could not be confirmed from an official source on 2026-11-27. Check them before relying on them.

1. Apple Developer Program enrollment time: Apple publishes no figure; only forum reports.
2. Apple individual-to-organization conversion: third-party sources only.
3. Whether Neon's prices through the Vercel Marketplace match direct Neon prices.
4. Ionic Appflow's end date: Ionic's own page blocked automated reading; seen only in search results.
5. Upstash availability and env var names through the Vercel Marketplace.
6. `BLOB_READ_WRITE_TOKEN` being added automatically when a Blob store is connected.
7. Play App Signing details (Google holds the app signing key; we hold the upload key).
8. Prices for the Figma plan, domain names, mailbox providers, password managers and the Google Cloud service account.
9. Cloudflare Registrar's at-cost pricing (Cloudflare's own claim).
10. Whether Payload's Resend email adapter is published at 4.0.0-beta.11.
