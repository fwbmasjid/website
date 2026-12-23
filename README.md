# FWB Masjid — website and operations handbook

**Islamic Da’awa Center of Fort Walton Beach · 300 South Ave, Fort Walton Beach, FL 32547**

Production: [fwbmasjid.org](https://fwbmasjid.org) · [Admin dashboard](https://fwbmasjid.org/admin) · [TV prayer display](https://fwbmasjid.org/display) · [Donate](https://fwbmasjid.org/donate) · [Source repository](https://github.com/fwbmasjid/website)

This is the independently operated FWB adaptation of Muhammad Asjad Rehman Hashmi's [open-source Islamic Center platform](https://github.com/asjad-rehman/opensource.islamic.center.platform). The original platform is a useful engineering reference, **not** the FWB production database, hosting project, payment account, or mail account.

**Handover date: December 18, 2026.** This document describes the intended production configuration and the implementation in this repository. Live provider settings (including permissions, subscriptions, domain verification and secrets) can change independently; verify them in their respective dashboards before modifying anything. Do not infer a secret value, current balance, or payment success from this README.

## Contents

- [Account ownership and access](#account-ownership-and-access)
- [How the platform fits together](#how-the-platform-fits-together)
- [Masjid staff operations](#masjid-staff-operations)
- [Cloudflare hosting and deployments](#cloudflare-hosting-and-deployments)
- [Data storage, backups and preservation](#data-storage-backups-and-preservation)
- [Stripe donations and payment tracking](#stripe-donations-and-payment-tracking)
- [Resend transactional email](#resend-transactional-email)
- [Secrets reference](#secrets-reference)
- [Development and verification](#development-and-verification)
- [Troubleshooting and emergency recovery](#troubleshooting-and-emergency-recovery)
- [Code map and instructions for future agents](#code-map-and-instructions-for-future-agents)

## Account ownership and access

**Masjid staff own the FWB service accounts and production data.** A technical maintainer can be granted limited access, but should not replace the masjid as account owner. These are separate systems with separate login credentials. The website admin password is not a GitHub, Cloudflare, Stripe or Resend password.

| System | Correct account / resource | What it controls | Who should use it |
|---|---|---|---|
| Website admin | [fwbmasjid.org/admin](https://fwbmasjid.org/admin) | Prayer times, public content, media, donations reporting, site settings, social posts | Authorized masjid staff |
| GitHub | [fwbmasjid/website](https://github.com/fwbmasjid/website), production branch `main` | Source, seed records, assets, changes and deployment history | FWB repository owner and approved maintainer `asjad-rehman` (repo write collaborator) |
| Upstream GitHub | [asjad-rehman/opensource.islamic.center.platform](https://github.com/asjad-rehman/opensource.islamic.center.platform) | Reference implementation developed for another masjid | Engineering reference only; do not push FWB-specific settings there |
| Cloudflare | [FWB account dashboard](https://dash.cloudflare.com/8dc3de7bd94789af3678feaad868bee9/home), account previously displayed as Muhammad@fwbmasjid.org's Account | DNS, TLS, Workers Builds, production Worker `fwbmasjid`, secrets, R2, Durable Objects, logs | FWB Cloudflare owner / scoped deployment maintainer |
| Stripe | [Islamic Daawa Center of Fort Walton Beach](https://dashboard.stripe.com/acct_1QZzbMG6hl9s2xxo/dashboard), account ID `acct_1QZzbMG6hl9s2xxo` | Actual payments, payment methods, invoices, recurring gifts, refunds, disputes, payouts, webhook destinations | FWB authorized treasury staff / restricted integration maintainer |
| Resend | [Resend dashboard](https://resend.com/domains), select the team containing the verified `fwbmasjid.org` domain | Sending-only API key, domain verification, transactional delivery logs | FWB authorized email administrator. The team/login identity is not recorded in this repo; verify correct domain and team rather than guessing. |
| Existing domain registration and incoming mail | FWB domain registrar and current mailbox provider (verify separately with the masjid owner) | Domain renewal and incoming staff mail | Masjid owner; Cloudflare DNS and Resend do not automatically replace either service |

> **Critical account check:** some maintainer sessions contain ICH, Confer, Estrah, or other organizations' accounts. Never use those Stripe keys, webhook secrets, R2 buckets, Resend teams, or GitHub repositories for FWB. For a browser task, check the account selector and account identifier before making changes. The masjid should retain account recovery and MFA independently of any volunteer or AI agent.

- GitHub: Cloudflare's official GitHub app is authorized for **only** `fwbmasjid/website` for Workers Builds. Maintain repository-specific access. A GitHub write collaborator is not necessarily an owner or administrator.
- Cloudflare: production is set up with an account-scoped Workers Builds deployment token. Do not transfer it into source control or expand it to another account.
- Stripe: the website uses a restricted server API key; staff use Stripe itself for financial operations. Never ask an agent to handle a full-access live secret in chat.
- Resend: use a sending-only API key restricted to the FWB domain, rather than a full-access key.
- When a staff member leaves, the masjid owner should revoke that person's access and rotate shared dashboard credentials where appropriate. Avoid broadening access to unrelated accounts.
- Account IDs, public payment links and resource names are provided as navigation aids, not credentials. Actual private values belong in an approved password manager / Cloudflare secret store.

## How the platform fits together

```mermaid
flowchart TD
  G["GitHub: fwbmasjid/website (main)"] --> B["Cloudflare Workers Builds"]
  B --> W["Cloudflare Worker: fwbmasjid"]
  V["Visitors / TV / staff"] --> W
  W --> R["Private R2: site content and uploads"]
  W --> D["SQLite Durable Objects: ledger, rate limits, legacy reservations"]
  V --> S["Stripe.js / Stripe Checkout"]
  W -->|"Create session / verify account / reconcile"| S
  S -->|"Signed payment webhooks"| W
  W -->|"Send transactional messages"| E["Resend: fwbmasjid.org"]
  E --> M["Staff contact inbox / donor email"]
```

- **Framework:** Next.js 16 App Router, React 19, TypeScript, Tailwind/CSS, OpenNext Cloudflare adapter, Wrangler. See [package.json](package.json) for pinned versions and scripts.
- **Hosting:** Cloudflare Workers (not a Vercel project or WordPress server). OpenNext produces the deployable Worker and static assets.
- **Source vs content:** GitHub contains code, default JSON seeds and bundled images. The live admin CMS writes to private Cloudflare R2, not GitHub. Cloudflare Durable Objects persist operational state. Redeploying code does not reset CMS content.
- **Prayer times:** Adhan.js calculates local adhan; staff publish actual iqamah and Friday congregational times. The display and public prayer pages use the same FWB schedule, not an external widget.
- **Money:** Stripe handles sensitive payment information and owns the authoritative payment records. The FWB local ledger is a scoped reporting index of verified events, not a second processor or bank account.
- **Email:** Resend delivers transactional notifications; it is not an incoming mailbox, financial system, or marketing tool.
- **Separation:** The production platform does not require Vercel, Supabase, Redis, an external masjid widget, or a GitHub personal access token for CMS storage. Standalone development and historical compatibility paths remain in code.

## Masjid staff operations

Sign in at [fwbmasjid.org/admin](https://fwbmasjid.org/admin/login). Ask the authorized masjid administrator for credentials through a secure channel. The current website authentication model is one configured administrative identity (not a per-staff role/permissions system), so access should be restricted to trusted personnel. Logout when using a shared computer.

The dashboard uses a desktop sidebar and a compact section picker on phones. Select a section to edit; navigation is addressable by `?tab=...`. Use the save or publish control, then check the public destination. Do not delete old records simply because they are not currently displayed.

| Section | Staff workflow |
|---|---|
| Overview | Review prayer schedule, warnings, upcoming events and announcements. |
| Prayer Times | Review calculated adhan vs published iqamah, set the five daily congregational times and Jumu'ah sessions, configure Maghrib after adhan when appropriate. Save, then verify `/prayer-times`, home and `/display`. |
| Announcements | Create, schedule, edit and publish announcements; expired items can remain stored. |
| Events | Maintain upcoming, recurring and past events. Old youth activity dates were migrated and should remain intact. |
| Programs & Services | Manage the live community programs and their images; services share the same public page. |
| Leadership | Maintain board and imam records and photos shown on the About page. |
| Resources | Manage Islamic resource links and halal resources with appropriate titles and details. |
| Donations | Review paid/pending/failed/expired gifts, subscriptions, risk/refund flags, webhook health and history reconciliation. Use Stripe for actual financial actions. |
| Media Library | Upload/reuse images and assign them to the active public pages, logo, or TV display. Clear a placement to restore its default; this does not delete the original upload. |
| Site Settings | Update contact information, map link, welcome text, mission, socials, About fundraising project and donation payment links. Save only changed fields. |
| Social post designer | Open `/admin/post-designer` to create social graphics from FWB content. Export graphics without modifying live announcements or donations. |

### Prayer times and TV

- [Public prayer times](https://fwbmasjid.org/prayer-times) and [TV display](https://fwbmasjid.org/display).
- TV: open `/display` in a full-screen browser on the TV or connected device. The standalone 16:9 layout shows large daily times, next adhan countdown, current Central Time and Jumu'ah. Use the normal TV/browser zoom setting if necessary. It refreshes the published schedule and media every minute, rolls over at local midnight, and retains the last verified data during a network failure.
- Calculation configuration is in [src/config/masjid.ts](src/config/masjid.ts): Fort Walton Beach coordinates, `America/Chicago`, North America method with 15° Fajr/Isha and standard (Shafi) Asr. This reflects the current implementation, **not** an independent religious ruling. Obtain imam approval before changing calculations. Actual iqamah times are staff-controlled; verify them around DST and seasonal changes.
- Do not copy ICH coordinates, schedules or religious settings into FWB. Treat `public/jamaat.json` as a seed only, not the authoritative current schedule.

### Public routes and retired sections

Active: `/`, `/prayer-times`, `/about`, `/events`, `/announcements`, `/programs-and-services`, `/resources`, `/contact`, `/donate`, `/donate/complete`, `/privacy`, `/display`.

Compatibility redirects:
- `/board` → `/about#leadership`
- `/programs` → `/programs-and-services`
- `/services` → `/programs-and-services#services`
- `/ramadan` → `/events`
- `/impact` → `/about`
- `/calculated-prayer-times` → `/prayer-times`

Ramadan and Impact are retired from current public navigation and the active admin UI. Their historic records, older editor components, API compatibility handlers, reservation Durable Object, media placement keys and underlying data are intentionally retained. Retired admin bookmarks return to Overview. The old reservation API still exists for compatibility; do not advertise or reopen booking without imam/staff approval and a deliberate restoration of its staff workflow. The current admin no longer exposes obsolete archive media placements or unused branding controls; their stored values remain intact.

## Cloudflare hosting and deployments

### Established production configuration

| Setting | Value |
|---|---|
| Worker | `fwbmasjid` |
| Production hosts | `fwbmasjid.org` and `www.fwbmasjid.org` (Worker Custom Domains) |
| Source | GitHub `fwbmasjid/website`, `main` |
| Build command | `npm run cf:build` |
| Deploy command | `npm run cf:deploy` |
| Configuration | [wrangler.jsonc](wrangler.jsonc), [open-next.config.ts](open-next.config.ts), [cloudflare/worker.js](cloudflare/worker.js) |
| Compatibility | Node.js compatibility; configured compatibility date and flags in Wrangler |
| Static assets | `.open-next/assets` via `ASSETS` |
| Self-reference | `WORKER_SELF_REFERENCE` points to the same `fwbmasjid` Worker |
| Version metadata | `VERSION`, used for the anonymous homepage edge-cache key |
| Other binding | `IMAGES` Cloudflare Images binding |
| Observability | Enabled; review Worker logs for errors without revealing personal data or secrets |
| Environment handling | `keep_vars: true`; live settings/secrets managed in production Worker settings |

1. Use the FWB Cloudflare account and open **Workers & Pages → fwbmasjid**. Check the Worker exists and production routes, GitHub integration, configuration and current deployment match the repository.
2. The approved GitHub connection deploys changes on `main`. For substantial work prefer a reviewable branch/PR, get authorization for publication, and merge only after testing; for an approved direct push, use a fast-forward commit.
3. On the **Builds/Deployments** screen, confirm the intended commit SHA, successful build and deployed version. GitHub success alone is not production success.
4. Visit the real domain and check content, public pages, auth, forms and TV display. Verify both hostnames. Never run mutating smoke scripts on production.
5. For an urgent rollback, see [recovery below](#troubleshooting-and-emergency-recovery).

**DNS:** Both web hostnames were migrated from the older Hostinger website to Worker Custom Domains. Cloudflare is the DNS authority for the site. Do not replace the zone, nameservers, MX, incoming-mail, SPF/DKIM/DMARC, verification TXT, or Resend sending records merely to deploy code. The old host and external systems were intentionally not erased. Domain billing/renewal is a separate obligation, and Resend is not the registrar.

**Costs:** Worker/R2/Durable Object/Resend and Stripe usage can incur charges according to each plan. R2 activation was approved; billing setup is required even where a free allowance applies. Verify current quotas and invoices in the relevant account. Do not activate paid add-ons or create new billable resources without approval.

### Worker bindings and data ownership

| Binding | Resource | Purpose |
|---|---|---|
| `SITE_CONTENT` | Private R2 bucket `fwbmasjid-site-content` | Production CMS records, history and image uploads |
| `SITE_CONTENT_DO` | SQLite `SiteContent` | Compatibility read fallback for the initial pre-R2 deployment; write fallback only when bucket is absent |
| `RAMADAN_RESERVATIONS` | SQLite `RamadanReservations` | Retained historical reservations, capacities and cancellations |
| `RATE_WINDOWS` | SQLite `RateWindow` | Rate limiting for login, contact, checkout and diagnostics |
| `DONATION_LEDGER` | SQLite `DonationLedger` | Verified payment/reporting rows, subscription status, refunds/risks, webhook delivery probes, event deduplication and receipts sent |

All four Durable Object classes and migration tags are declared in `wrangler.jsonc` and exported by `cloudflare/worker.js`. Do not rename, delete/recreate or reset the namespaces, migration tags, Worker or bucket; that can orphan historical data. New schema changes should be additive and backward compatible. Keep the R2 bucket private; do not enable public bucket access to fix photo rendering.

## Data storage, backups and preservation

| Resource | Read/write location |
|---|---|
| Site content | R2 `content/<name>.json` for mutable records; bundled `public/*.json` seeds when no stored content exists |
| History | R2 `history/<name>/<timestamp>-<uuid>.json`, prior stored document preserved before overwriting |
| Media | R2 `uploads/<filename>`; exposed via controlled `/api/media/[name]` route |
| Media placements | CMS content records; reference existing assets rather than duplicating them |
| Donation reports | Cloudflare SQLite Durable Object; Stripe is authoritative for financial records |
| Old reservations | Existing SQLite Durable Object; private booking records are not in public JSON or GitHub |
| Design assets | `public/brand/`, `public/fonts/`, bundled legacy images |

- CMS storage code: [remote-storage.ts](src/lib/remote-storage.ts), [cloudflare-storage.ts](src/lib/cloudflare-storage.ts). Reads prefer R2, then the initial DO compatibility store, then repository seeds. R2 writes archive the previous document and invalidate the content tag; the anonymous homepage may remain cached until the next minute. Standalone development has separate optional Redis/GitHub and local `/tmp/fwbmasjid-*.json` fallbacks. They are **not** production requirements.
- Upload JPG/JPEG, PNG, GIF or WebP up to 5 MB. Require meaningful alt text for placements. Arbitrary SVG uploads are rejected; the repository-owned official brand SVG is an explicitly trusted selection. Clearing a placement never erases a binary. Do not expose donor details, phone numbers, documents, or other private media as public images.
- Old WordPress/Hostinger content and external widget configuration were preserved in prior hosting and Git history, not deleted. Migrated seed includes the old youth activity dates and incomplete imam biography excerpt. The imam image is a crop of the former public listing; original remote image binary was not retrievable. The active system no longer links to ConnectMazjid.
- **Backups:** Git history is only code and seed history. R2's per-edit history is useful, but is not an independent off-account backup or a complete DO backup. Establish an owner-approved recurring secured export/backup of R2 and existing Durable Object records; retain relevant Stripe exports separately in the masjid's protected records. Do not claim an automatic off-site backup exists unless actually configured and verified. Keep private data encrypted and access-limited; never commit it to GitHub.
- **Restore content:** identify the correct history object through the R2 dashboard, take a backup of the current record, inspect/redact privately, and restore via the admin or an authorized maintenance operation. Validate the public page and refresh/cache behavior. Restoring a previous Worker version alone does not restore R2 content or ledger records.
- **Never delete** historic content, upload objects, reservation records, payment records, ledger entries or old hosting data as a routine cleanup. Hiding a deprecated editor/page is separate from deleting storage.

## Stripe donations and payment tracking

### Current design

[Donate](https://fwbmasjid.org/donate) supports flexible one-time giving ($1–$100,000 validated server-side) and monthly gifts of $25, $50 and $100 USD. The donation page has no FWB-hosted card number/expiry/CVC input: Stripe.js renders Stripe's secure embedded Checkout. Stripe collects and tokenizes payment details within its own secure components.

Embedded checkout is preferred when fully configured and the enabled payment link matches the verified FWB link. Stripe-hosted Payment Links remain a fallback when embedded checkout cannot initialize or when settings specify a different supported Stripe link. A hosted fallback can send the donor to `donate.stripe.com` by design. The page does not fabricate a success message or treat browser navigation as payment confirmation.

**Correct live account:** `acct_1QZzbMG6hl9s2xxo`, Islamic Daawa Center of Fort Walton Beach. Code checks live account identity before creating sessions, reconciling or running a probe. The server client pins Stripe API version `2026-12-16.endive` in [stripe-server.ts](src/lib/stripe-server.ts); inspect the live webhook destination's configured snapshot event version as well and test schema compatibility before upgrading it.

These are the verified public payment links and matching identifiers in [stripe-data.ts](src/lib/stripe-data.ts):

| Gift | Hosted fallback | Stripe Payment Link ID |
|---|---|---|
| One-time | [Donate](https://donate.stripe.com/00wfZhfvHb1lh2lcDyfAc00) | `plink_1UnuRZG6hl9s2xxo5KgbTH0o` |
| $25 monthly | [Donate $25](https://donate.stripe.com/3cI8wPfvHc5pfYh5b6fAc01) | `plink_1UnuWiG6hl9s2xxoDDqi47X8` |
| $50 monthly | [Donate $50](https://donate.stripe.com/eVqbJ1bfr2uPfYh7jefAc02) | `plink_1UnuXvG6hl9s2xxotYvUOw0U` |
| $100 monthly | [Donate $100](https://donate.stripe.com/aFa7sL6Zb1qLcM56fafAc03) | `plink_1UnuYOG6hl9s2xxoKRPEAmPF` |

One-time donation Product ID: `prod_VpZaRMEqAtsmRZ`. Monthly prices are looked up from the known links and verified for the exact USD amount and monthly interval before creating a session. Metadata source `fwbmasjid-website` scopes embedded sessions and subscriptions. Four links are also in the seeded settings. If treasury staff replace a Stripe link/product/price, coordinate an update to the server allowlist, CMS settings, reconciliation filters and tests. Do not silently break embedded checkout by changing a link in only one place.

### Payment methods and Stripe configuration

In the correct FWB dashboard, review Payment Links, Products, Payment methods and Payment method domains. The requested configuration is cards, Apple Pay and Google Pay where eligible, with Klarna disabled for FWB checkout. Wallet appearance depends on Stripe's enabled methods, domain registration, donor device/browser, wallet setup, currency and transaction eligibility. Register/verify both production hostnames for available wallet methods. HTTPS is required. A missing wallet button on one browser is not proof Stripe is broken. Do not change an account-wide configuration without owner approval.

**Restricted key:** account read for identity verification, Checkout Sessions read/write (including expiry for diagnostics), Products/Prices/Payment Links read, Subscriptions/Invoices/Invoice Payments/Payment Intents/Charges read. Use the least privileges needed; no refund, payout, banking or balance-write access. Store only in `STRIPE_API_KEY` in the Worker secrets. A publishable key alone cannot create a payment session or verify a webhook. Never expose the restricted or signing key to Stripe.js.

### End-to-end flow

1. Visitor selects one-time or monthly amount and continues on `/donate`.
2. Browser calls POST `/api/donations/session`. It validates allowed origin, rate limits, integer cents, request ID, permitted options and configured link. Worker checks the Stripe account, creates an idempotent embedded Checkout Session and returns the session **client secret** to that browser only.
3. Stripe.js mounts Checkout. Processing, payment methods, authentication (including 3DS) and payment data stay with Stripe. Completion returns to `/donate/complete`.
4. Stripe delivers a **signed snapshot webhook** to `/api/donations/webhook`. Server validates signature/age and live vs test mode before processing and scopes events to FWB links or source metadata. It deduplicates events, accounts for delayed/late delivery, tracks transitions, and updates the durable ledger.
5. A qualifying verified paid event triggers a Resend acknowledgment (once per verified gift, including paid monthly invoices). Stripe's official billing/receipt functionality is independent.
6. Staff check `/admin?tab=donations` for reports and follow Stripe dashboard references for actual payment investigation.

### Webhook setup and events

In Stripe Workbench / Developers → Webhooks / Event destinations, verify a destination in the **FWB account** at:

```text
https://fwbmasjid.org/api/donations/webhook
```

Use snapshot events; verify its API version against tested payload schemas. Required subscription list:

- `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`
- `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`
- `invoice.paid`, `invoice.payment_failed`, `invoice.voided`
- `charge.refunded`, `charge.dispute.created`, `charge.dispute.updated`, `charge.dispute.closed`
- `radar.early_fraud_warning.created`

Store the destination-specific signing secret in the Cloudflare Worker as `STRIPE_WEBHOOK_SECRET` (not a Stripe API key). Keep `STRIPE_MODE=live` and `STRIPE_EMBEDDED_ENABLED=true` only after verifying account, keys, destination, and hosted fallback. Use isolated sandbox resources for test card transactions and a test signing secret; never switch live production to test mode or reuse its ledger for test events.

### Admin Donations tab

- Ledger reports **gross confirmed amounts before fees and refunds**, alongside pending/failed/expired statuses, refund amounts, disputes, warnings and tracked subscription states. A missing row is not proof no donation occurred. Never use this screen as a bank balance/payout report.
- Use historical reconciliation to import paginated matching sessions and invoices and refresh relevant charge/refund flags. It does not charge donors, resend historic receipts, or import unrelated account activity. Complete the pagination and check the status. Do not use the ledger to change subscriptions/refunds; do so in Stripe with appropriate authorization.
- **Test webhook:** an authenticated, rate-limited probe creates a private unpaid Checkout Session, registers a diagnostic ID and immediately expires it. Wait for a real signed `checkout.session.expired` delivery. Probes are excluded from gift totals; no card, charge or payment confirmation is used. Confirm successful Stripe delivery and matching admin diagnostic result. If expiry fails, inspect the session privately; never pay it.
- **Receipt previews:** sample one-time/monthly email templates and a test control are available from Donations. These use synthetic data and do not notify real donors.
- Privacy: ledger masks donor email and stores scoped payment/receipt references rather than full card, bank or raw event data. Do not add donor PII to logs, analytics, public routes or Git.
- Financial truth remains Stripe. Treasury staff manage refund, fraud, dispute, cancellation, tax, payout and reconciliation decisions in Stripe. A receipt acknowledgment is not a tax-deductibility determination.

## Resend transactional email

### Account and domain

Use the Resend team owning verified `fwbmasjid.org` in [Domains](https://resend.com/domains). Check the verification status and DNS records in the correct FWB Cloudflare zone. Preserve existing mail records; follow Resend's exact DNS values for its sending configuration, do not overwrite MX for incoming mail.

- From: **FWB Masjid <notifications@fwbmasjid.org>**
- Staff distribution and reply address: configured site contact address when it belongs to `@fwbmasjid.org`; fallback **info@fwbmasjid.org**.
- Sending-only key restricted to the verified FWB domain, stored as `RESEND_API_KEY` in the production Worker.
- Resend is outbound transactional delivery, not an incoming inbox. Staff must retain access to the actual contact mailbox.

### Emails enabled in code

| Trigger | Recipient / behavior |
|---|---|
| Contact form `/contact` → `/api/contact` | Fixed authorized staff inbox; user's email is reply-to. Input validation, origin checks, rate limits and request idempotency prevent use as an open relay. |
| Confirmed live donation webhook | Donor email from signed event; branded one-time or monthly acknowledgment with confirmed amount, event/date, donation reference and optional name. |
| Each paid monthly invoice | Acknowledgment for that paid invoice, not merely creation of a subscription. |
| Legacy confirmed iftar booking (if restored) | Best-effort staff alert; old bookings use phone only, not donor email. Currently retired from public navigation and active staff UI. |
| Admin donation receipt test | Synthetic one-time and recurring receipts only to Resend's designated simulation inbox `delivered@resend.dev`. |

Receipt rendering and email composition: [email-content.ts](src/lib/email-content.ts), [donation-email.ts](src/lib/donation-email.ts). Server API wrapper: [transactional-email.ts](src/lib/transactional-email.ts). Preview/diagnostic endpoint: `/api/admin/donations/receipt`. Test templates in the admin UI and Resend dashboard, not by charging a real card or mailing an unsuspecting donor.

The verified paid-event sender uses stable per-gift deduplication and provider idempotency keys; sandbox events and history reconciliation do not send actual donor receipts. Check Stripe and Resend separately if there is a failed receipt. Delivery accepted by Resend does not guarantee inbox placement. Do not blindly resend or replay events to force another donor email. Stripe may also send its official receipt and subscription billing emails, depending on account settings.

## Secrets reference

All of the following are **names only**. Production values are managed in **Cloudflare → Workers & Pages → fwbmasjid → Settings → Variables and Secrets**. Use encrypted secret storage for credentials; avoid putting them into build variables unless explicitly needed. Do not reveal values from browser, screenshots, dashboard logs, terminal output, GitHub, README or agent chat.

| Name | Source / purpose | Notes |
|---|---|---|
| `ADMIN_EMAIL` | Masjid owner-configured login identity | Distinct from public contact address; not necessarily the Cloudflare login |
| `ADMIN_PASSWORD` | Admin password | Prefer a securely generated strong password; if both password and hash are set, plaintext takes precedence in current code |
| `ADMIN_PASSWORD_HASH` | Optional bcrypt hash for login | Alternative to `ADMIN_PASSWORD`; use bcrypt cost 12 per helper |
| `JWT_SECRET` | Random session-signing secret | At least 16 characters enforced; use a strong 32+ byte random secret. Rotating it invalidates sessions. |
| `STRIPE_API_KEY` | Restricted FWB Stripe server API key | Server only; account- and mode-correct |
| `STRIPE_PUBLISHABLE_KEY` | Matching Stripe publishable key | Public by design, but store via Cloudflare config for correct mode/account |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for exact FWB event destination | Server only; no substitution with API key |
| `STRIPE_MODE` | `live` for FWB production | `test` exclusively in isolated local/sandbox deployment |
| `STRIPE_EMBEDDED_ENABLED` | `true` for verified embedded checkout | `false` disables embedded checkout while preserving hosted links |
| `RESEND_API_KEY` | Domain-scoped sending-only FWB Resend key | Server only |

[.env.example](.env.example) documents local variable names. Optional legacy standalone fallback variables (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `CONTENT_REPO_OWNER`, `CONTENT_REPO_NAME`, `CONTENT_REPO_BRANCH`, GitHub token aliases) **should not be configured for normal Cloudflare production**. Do not import upstream .env files. The Cloudflare GitHub deployment token and account access remain in their respective provider systems.

Authentication: HTTP-only, production Secure, SameSite=Lax seven-day admin JWT cookie; rate-limited login and authorized mutation routes. No self-sign-up or role separation exists today. Missing credentials/signing secret disable login; do not add a hardcoded fallback or public password reset. Any password/key rotation requires owner approval, deployment and carefully coordinated verification; never delete the old key until its replacement is confirmed, except in a confirmed compromise.

## Development and verification

### Set up locally

Use the repository's pinned Node-compatible dependencies (Node 22 LTS or newer compatible with the lockfile/toolchain; check the actual build environment) and npm. In an ordinary development clone:

```sh
git clone https://github.com/fwbmasjid/website.git
cd website
npm ci
npm run dev
```

The Next.js dev server shows seed/local content. It does not faithfully reproduce Cloudflare R2 or Durable Objects. For real Worker behavior, use local Wrangler after building. [AGENTS.md](AGENTS.md) requires reading the installed Next.js 16 documentation in `node_modules/next/dist/docs/` before making framework changes.

```sh
npm run typecheck
npm run build
npm run cf:build
node --experimental-strip-types --test scripts/brand.test.mjs scripts/display.test.mjs scripts/email.test.mjs
```

### Isolated Worker smoke tests (no live keys or live storage)

In a separate terminal, after a successful Cloudflare build:

```sh
npx wrangler dev --local --ip 127.0.0.1 --port 8792 \
  --persist-to "$(mktemp -d /tmp/fwb-local-qa.XXXXXX)" \
  --var ADMIN_EMAIL:qa@example.invalid \
  --var ADMIN_PASSWORD:local-only-password \
  --var JWT_SECRET:local-only-secret-at-least-32-bytes \
  --var STRIPE_MODE:test \
  --var STRIPE_WEBHOOK_SECRET:whsec_local_qa_only \
  --var STRIPE_EMBEDDED_ENABLED:false
```

In another terminal:

```sh
node scripts/smoke-worker.mjs
node scripts/smoke-donations.mjs
```

Examples of fixtures tested: actual Worker pages/redirects, official assets/fonts, auth, upload byte integrity, placement, R2 content/persistence, archived capacity/cancellation, verified/unverified Stripe signatures, duplicate events, delayed payments, unrelated account events, monthly invoices, refunds/disputes/risk states, privacy, admin diagnostics and hosted fallback. These are local test transactions/events only; they do not exercise live Stripe/Resend end-to-end delivery. The old `scripts/test-cache-invalidation.mjs` is an upstream legacy script with old ICH paths and retired features; do not use it as an FWB release gate without updating it.

### Release checklist

- [ ] Confirm correct repository, branch and account context. Inspect current HEAD; preserve concurrent changes.
- [ ] Read relevant code and keep legacy stored records, API auth, migrations, and secrets intact.
- [ ] Typecheck, production Worker build, relevant unit tests and isolated smoke tests pass.
- [ ] Check desktop and real phone widths (~320, 390, 768px), touch targets, navigation, keyboard/focus, forms, donation reporting, media selection and social-post export.
- [ ] Preview donation flows using safe sandbox fixtures; never use a live payment or place a live donation to test.
- [ ] Inspect the diff for secrets/PII, unrelated files or accidental media/data deletion.
- [ ] Commit meaningful changes and publish only with authorization.
- [ ] Confirm Cloudflare's successful build/deployed version for the intended commit.
- [ ] Smoke-check production public URLs, signed-out admin redirect, authorized admin views and Stripe fallback. Use the non-payment webhook diagnostic and synthetic Resend test only when appropriate and approved.
- [ ] Record test results and any limitations; update this README if workflow, bindings, account contexts or security change.

## Troubleshooting and emergency recovery

| Symptom | Check / action |
|---|---|
| GitHub changed, website did not | Inspect FWB Worker Builds and deployment status/commit, GitHub app repo access, build command and errors. Verify correct Worker/branch. |
| 5xx or site blank after deploy | Inspect Worker logs/version. Roll back to the previous known-good Worker deployment via Cloudflare, then fix/revert code in GitHub. Do not delete/recreate Worker, domains, bindings or storage. |
| Admin login fails | Ensure correct FWB admin identity, password/hash precedence, JWT secret, recent session/expiry and rate limit. Verify secret **presence**, never print secret values. Ask the owner for authorized credential recovery. |
| Saved content not visible | Check R2 binding/name, current stored record and history, API response and cache invalidation. Homepage edge cache expires by the next minute. Refresh and verify the correct domain. |
| Photos absent | Verify valid format/size, media library, published slot/item, and controlled media URL; check private R2 data. Never open the whole bucket to the public. |
| TV time wrong | Verify FWB timezone and published iqamah; review method with imam; wait a minute or refresh browser; check TV/device connectivity. |
| Donation buttons redirect | Check embedded-enabled flag, Stripe key mode/account, configured payment link vs known allowlist, domain registration and session API errors. Hosted link fallback is intentional. |
| Wallet option absent | Verify Stripe payment methods, both verified production domains and wallet-capable device/browser; Stripe determines eligibility. |
| Payment made but absent in admin | Check signed webhook delivery in correct Stripe account and Worker logs, sync history using admin Donations, confirm website source/known link; use Stripe as truth. Never repeat a charge. |
| Webhook 4xx or missing | Check endpoint URL, correct destination signing secret, snapshot schema/version, mode, event types, and signature timestamp; use the non-payment probe and review delivery. |
| Donor receipt or contact email missing | Verify signed paid event (for donations), receipt dedup status, Resend domain/key, sender/recipient, delivery/bounce logs; check spam and recipient mailbox. Use synthetic receipt test. |
| DNS or staff email stopped | Check both hostname routes and zone status. Compare DNS with known-good recorded state; preserve MX/TXT and Resend records. Don't replace nameservers without approval. |
| Concern about a leaked key | Restrict access, inform owner, revoke/rotate affected credential, reinstall replacement in correct Worker, verify safely, review provider logs. Never paste the leaked value into a ticket. |

**Rollback boundaries:** Worker rollback restores application code, not R2 or Durable Object state. A Git revert on `main` creates a new deployment and preserves history. Reconcile code and active deployment after emergency rollback. Cloudflare's data restore/backup capabilities and retention vary by service; inspect actual available recovery points before taking action. Coordinate any financial data correction with FWB treasury.

## Code map and instructions for future agents

| Area | Files |
|---|---|
| Public pages and API endpoints | [src/app/](src/app/) |
| Admin route shell and responsive CSS | [src/app/admin/](src/app/admin/) |
| Admin dashboard/editor components | [src/components/admin/](src/components/admin/) |
| Shared visual identity | [src/lib/theme.ts](src/lib/theme.ts), [src/lib/brand.ts](src/lib/brand.ts), [src/app/globals.css](src/app/globals.css), [public/brand/](public/brand/) |
| FWB location, timezone and calculations | [src/config/](src/config/), [src/lib/prayer-calculation.ts](src/lib/prayer-calculation.ts), [src/lib/jamaat.ts](src/lib/jamaat.ts) |
| Display | [src/app/display/](src/app/display/), [src/lib/display-model.ts](src/lib/display-model.ts) |
| Site storage models | [src/lib/store.ts](src/lib/store.ts), [src/lib/remote-storage.ts](src/lib/remote-storage.ts), [src/lib/cloudflare-storage.ts](src/lib/cloudflare-storage.ts) |
| Media | [src/lib/media.ts](src/lib/media.ts), [src/lib/media-store.ts](src/lib/media-store.ts), [src/app/api/admin/media/](src/app/api/admin/media/), [src/app/api/admin/upload/](src/app/api/admin/upload/) |
| Stripe | [src/lib/stripe-data.ts](src/lib/stripe-data.ts), [src/lib/stripe-server.ts](src/lib/stripe-server.ts), [src/app/api/donations/](src/app/api/donations/) |
| Donation ledger and other DOs | [cloudflare/](cloudflare/) |
| Email and templates | [src/lib/email-content.ts](src/lib/email-content.ts), [src/lib/transactional-email.ts](src/lib/transactional-email.ts), [src/lib/donation-email.ts](src/lib/donation-email.ts) |
| Auth / validation / rate limiting | [src/lib/auth.ts](src/lib/auth.ts), [src/lib/admin-routes.ts](src/lib/admin-routes.ts), [src/lib/rate-limit.ts](src/lib/rate-limit.ts), [src/lib/validate.ts](src/lib/validate.ts) |
| Build and tests | [wrangler.jsonc](wrangler.jsonc), [scripts/](scripts/), [package.json](package.json) |

**Visual identity:** path-only official FWB SVG wordmark, reversed dark-surface version and small emblem are in `public/brand/`. Navy `#285676` and emerald `#05BD6B` inspire the interface; use darker emerald for accessible foregrounds. Self-hosted Manrope and Lora (OFL Latin fonts) and the existing Madina Arabic font. Keep sharp rectangular design, restrained typography, accessible contrast, generous spacing, concise copy and mobile responsiveness. Preserve photo history when changing placements. Clearing a custom logo restores the vector brand.

**Future maintainers / AI agents:**
1. Start here, then inspect the real latest GitHub source and deployment. Read `AGENTS.md` and relevant Next.js documentation. The upstream masjid is a reference, not a replacement for this fork.
2. Use the correct FWB provider accounts shown above. Prefer narrowly scoped authorized integrations. If the connector opens another organization, switch accounts with the owner's help; do not use a token from that organization.
3. Change code and data differently: code through GitHub, content through admin/R2, money through Stripe, delivery through Resend. Do not use Git commits to reset production settings.
4. Preserve historic records and reversible changes, even for retired UI. Avoid adding obsolete pages or provider links. Never copy ICH content, secrets, addresses, or payment identifiers to FWB.
5. Keep secrets encrypted and all donor/booking PII out of source, screenshots, logs and public data. Do not run live transactions, refunds, subscription edits, DNS changes, billing activation, credential resets or permission grants without explicit authorization.
6. Test locally with isolated persistence; verify production separately. Be precise about what was tested and what needs owner action. Never claim success solely because a build passed.
7. Update this handbook, the configuration example, and regression tests whenever behavior changes; record any new provider or integration in the account inventory.

### Fundraising campaigns

The admin **Fundraising Campaigns** tab stores campaigns and verified offline gifts in the existing mode-specific DonationLedger Durable Object. It initially offers a **draft** $45,000 roof replacement project; review the description, upload an authentic Masjid photo, and publish explicitly. The path is permanent: `/fundraisers/roof-replacement`. Published campaigns appear on the home and donate pages and in the sitemap. Close a campaign to stop new checkout sessions; sessions already issued may still complete, and are attributed to the original campaign. Drafts are not public. No generic Stripe Payment Link fallback is offered for a designated gift, because it would lose its designation.

Online gifts use server-validated campaign slugs on Stripe Checkout and PaymentIntent metadata. The signed webhook and reconciliation paths use this metadata for attribution. Progress includes confirmed USD gifts, subtracts refunds, excludes flagged/disputed gifts, and adds verified non-void offline records, before fees. General donation history remains inclusive of campaign gifts, so do not add campaign totals to the general Stripe total. Offline records use unique accounting references and retain void history; they are not a replacement for bookkeeping or bank reconciliation. Record no donor names or bank information in references.

The confirmation page emits a first-party `fwb:donation-confirmed` event for Stripe-confirmed live one-time USD payments, with a reference, value and currency. No Google tag or external tracking is installed. Configure a consent-aware conversion action with transaction deduplication separately; do not send donor details or campaign identity to ad platforms.

Validation: `node scripts/campaign-ledger.test.mjs` exercises accounting logic in isolated in-memory SQLite. After building and starting the isolated Worker as described above, run `node scripts/smoke-donations.mjs` then `node scripts/smoke-campaigns.mjs`. Verify actual Stripe sandbox checkout and Cloudflare deployment before accepting campaign gifts.
