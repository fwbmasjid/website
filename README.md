# FWB Masjid website

Adapted from Muhammad Asjad Rehman Hashmi's [open-source Islamic Center platform](https://github.com/asjad-rehman/opensource.islamic.center.platform).

Next.js 16 + OpenNext for Cloudflare Workers. Independent branding, content, location, settings, cache namespace, and storage. No original masjid payment accounts, contact integrations, images, or content records are included.

## Public website
- Home, prayer times, about, events, community programs and services, resources and contact.
- Public pages now use native content records. Adhan is calculated using Adhan.js and congregational times are managed in the Prayer Times admin tab. The previous widget configuration is preserved in Git history; no records in the external system or old hosting have been deleted.
- Ramadan hub with Taraweeh roster, multi-date iftar reservations, phone-only bookings and staff cancellations (closed until staff publishes the schedule).
- Full-screen display with the official prayer schedule.
- /donate: secure embedded Stripe Checkout when activated, with hosted Payment Links as a fallback. Flexible one-time giving and $25, $50 and $100 monthly gifts; individual hosted links remain editable through Site Settings. The Donations admin tab tracks verified webhooks and historical reconciliation in a separate SQLite ledger. Restricted keys and signing secrets belong only in Cloudflare secrets.

## Development
```sh
npm ci
npm run typecheck
npm run build
npm run cf:build
npm run cf:preview
```

## Cloudflare deployment
1. The production deployment uses the private Standard R2 bucket `fwbmasjid-site-content` (`SITE_CONTENT`) for durable site content and photos. A SQLite-backed Durable Object (`SITE_CONTENT_DO`) remains as a compatibility read fallback for the initial no-billing deployment and an option for other masjids. All new writes go to R2. Photos retain their 5 MB per-file limit.
2. Connect this repo to a new Worker named `fwbmasjid` using Workers Builds. Build command `npm run cf:build`; deploy command `npm run cf:deploy`. Node compatibility is declared in wrangler.jsonc. Durable Objects use SQLite (site content, reservations and rate windows). The worker self-reference must target the same worker.
3. Set `ADMIN_EMAIL`, `ADMIN_PASSWORD` (or bcrypt hash), and `JWT_SECRET` as Worker secrets. Login is disabled without proper credentials. Do not reuse credentials from another masjid.
4. Test routes and integrations on the workers.dev preview, including prayer schedule, Stripe payment links, contact and admin persistence. Verify published schedule and payment destinations.
5. Both custom domains (fwbmasjid.org and www.fwbmasjid.org) are recorded in wrangler.jsonc after the successful, approved DNS cutover. Preserve the existing MX/TXT and mail configuration; future deployments should not alter mail records.

See .env.example for local development. The repository contains a public embed identifier from the existing website, not a Stripe or admin secret.

## Content notes
The address and phone are from public current listings, leadership and Qur’an session from the existing masjid website. Iqamah data in the staff reference view is an initial snapshot only; the published widget supersedes it. Verify contact details, schedule, official logo, and all content with masjid staff. No live payment was attempted.

Source platform: Muhammad Asjad Rehman Hashmi. Data and deployment ownership: FWB Masjid.

### Media and content preservation

Staff can sign in at `/admin?tab=media` using the existing admin credentials. Upload
a JPG, PNG, GIF or WebP (up to 5 MB), choose an existing image from the private
R2-backed library, and assign it to the logo or any public section/page. An
accessible description is required for page placements. Events, programs, board
members, announcements and impact stories also have individual image pickers.
Changing or clearing any placement **does not delete the original image**.
Existing content documents are retained under `history/` in the private storage
bucket before changes are saved. Public pages read the same legacy content records
and original public integrations are preserved in Git history; historical WP hosting and records remain
outside the deployment and are not removed by this code.

### Local production-worker regression test

Run the Cloudflare build, then start a **local** Wrangler instance with a separate
`--persist-to` directory and the test-only credentials documented in
`scripts/smoke-worker.mjs`. Run the smoke script against port 8792. It exercises
the public routes, admin auth, R2 media upload/reuse/placement, CMS and Ramadan
capacity/cancellation with synthetic records in isolated storage. Never run the
test against live production.

### Legacy public content preservation
The prior board listing exposed a truncated imam biography, including the unfinished fragment saved as `legacyBiographyExcerpt` in the seed, and the old calendar exposed the eight completed youth activity dates. Both are retained in native records. The bundled imam image is a crop of the photograph shown on the previous public listing (the original remote binary could not be retrieved). The external account and original hosting have not been altered.

## Embedded donations and webhook activation
The public donation page uses embedded Stripe Checkout only when the server is
configured and explicitly enabled; otherwise the four verified Stripe Payment
Links continue working. The ledger is an isolated SQLite Durable Object,
not the masjid content/media bucket. The administrator-only Donations tab shows
gross confirmed payments before fees/refunds, individual statuses, risk/refund
flags, subscription states, delivery health, and paginated reconciliation.
No card/bank data or raw Stripe event payloads are stored. Donor emails are masked.
Stripe remains authoritative for actual payments and subscription changes.

1. Use a separate Stripe sandbox to validate the checkout and webhook integration.
   Create a restricted API key with account read (account identity verification),
   Checkout Sessions write/read, Products/Prices/Payment Links read, Subscriptions,
   Invoices/Invoice Payments, Payment Intents and Charges read. No refund,
   payout, or balance-write permission. Store it in the Cloudflare Worker secret
   named STRIPE_API_KEY (never source code). Store the matching publishable key in
   STRIPE_PUBLISHABLE_KEY. Use STRIPE_MODE=test only in an isolated environment.
2. In the FWB Stripe account, create a snapshot event destination at
   https://fwbmasjid.org/api/donations/webhook with API version 2026-11-18.endive,
   subscribed to checkout.session.completed, checkout.session.async_payment_succeeded,
   checkout.session.async_payment_failed, checkout.session.expired,
   customer.subscription.created, customer.subscription.updated, customer.subscription.deleted,
   invoice.paid, invoice.payment_failed, invoice.voided, charge.refunded,
   charge.dispute.created, charge.dispute.updated, charge.dispute.closed,
   radar.early_fraud_warning.created. Store the signing secret in Cloudflare as
   STRIPE_WEBHOOK_SECRET. Verify a signed delivery. In the Stripe dashboard, register
   the FWB donation domain for eligible wallet payment methods.
3. In admin Donations, reconcile Stripe history; the paginated import scopes
   records to the FWB donation links or website checkout metadata. Review historical
   refunds and disputes in Stripe. Test full sandbox transactions, pending and
   delayed settlement, renewal events, malformed signatures and repeat deliveries.
4. After confirming the live account (acct_1QZzbMG6hl9s2xxo), live webhook
   destination, and matching restricted and publishable keys, set
   STRIPE_MODE=live and STRIPE_EMBEDDED_ENABLED=true. Do not execute an actual
   donation simply to test. If checkout is unavailable, the public hosted links
   remain usable. Never store credentials in GitHub or logs.

The Donations admin screen includes a rate-limited **Test webhook** control. It creates a private unpaid Checkout Session, registers a diagnostic reference and immediately expires it. Stripe sends a real signed `checkout.session.expired` delivery; diagnostics are excluded from donation totals. No card or payment confirmation is used.
## Transactional email
The verified fwbmasjid.org Resend domain is used for contact inquiries, new-iftaar staff notifications, and acknowledgments of confirmed live donations (including each paid monthly invoice). Configure a domain-restricted sending-only `RESEND_API_KEY` as an encrypted production Worker secret. Sender: `notifications@fwbmasjid.org`; replies and staff notifications use the configured FWB domain contact address (fallback `info@fwbmasjid.org`). No email addresses are required for Ramadan reservations. Contact forms have a fixed staff recipient, bounded inputs, origin/rate checks and idempotent retry; do not use them for marketing. Donation acknowledgments are sent only from signed, scoped, paid webhook events; not historical reconciliation or sandbox events. Stripe remains the source of official payment receipts and billing notices. Check the Resend email dashboard for delivery status. No live key belongs in source, CI or logs. Staff reservation notifications are best-effort and never block a confirmed reservation. Test contact validation and templates offline with `node --experimental-strip-types --test scripts/email.test.mjs`.

The Donations admin includes private one-time and monthly receipt previews and a rate-limited **Test both with Resend** control. The test submits conspicuously marked synthetic receipts only to Resend’s designated `delivered@resend.dev` simulation inbox, never to a donor. The production receipt uses the verified paid event date, confirmed ledger amount, a short donation reference, and an optional name from the signed event. It is a payment acknowledgment, not a tax-deductibility statement. The existing per-gift email deduplication and signed event checks remain in force.

The TV route `/display` uses an independent 16:9 dashboard with five large prayer tiles, Friday timings, local Central Time clock, next-adhan countdown, and the existing logo/display media placements. It refreshes the published iqamah and media settings every minute without refreshing the screen, rolls over locally at midnight, and retains the last verified schedule if a network request fails.

About and Leadership now share `/about#leadership`; Programs and Services share `/programs-and-services#services`. The former Ramadan and Impact public pages redirect to Events and About respectively. Their historic data, media, admin interfaces and reservation records are preserved.

## Visual identity
The official FWB Masjid emblem and wordmark are transparent, path-only SVGs under `public/brand/`, with a reversed version for dark surfaces and an emblem for small applications. Navy (`#285676`) and emerald (`#05BD6B`, with darker emerald for accessible text/controls) drive the public interface and admin theme. Manrope and Lora are self-hosted, Latin-subset OFL fonts; the existing Madina Arabic font remains in place. The admin may still deliberately assign a custom logo from the media library. Clearing the slot restores the official vector logo, and all historic uploads remain available. Arbitrary SVG uploads are still rejected; only the repository-owned official wordmark is selectable as a trusted SVG.
