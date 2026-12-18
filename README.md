# FWB Masjid website

Adapted from Muhammad Asjad Rehman Hashmi's [open-source Islamic Center platform](https://github.com/asjad-rehman/opensource.islamic.center.platform).

Next.js 16 + OpenNext for Cloudflare Workers. Independent branding, content, location, settings, cache namespace, and storage. No original masjid payment accounts, contact integrations, images, or content records are included.

## Public website
- Home, prayer times, about, events, community programs and services, resources, impact updates, contact.
- Public pages now use native content records. Adhan is calculated using Adhan.js and congregational times are managed in the Prayer Times admin tab. The previous widget configuration is preserved in Git history; no records in the external system or old hosting have been deleted.
- Ramadan hub with Taraweeh roster, multi-date iftar reservations, phone-only bookings and staff cancellations (closed until staff publishes the schedule).
- Full-screen display with the official prayer schedule.
- /donate: hosted Stripe Payment Links for a flexible one-time gift and fixed $25, $50 and $100 monthly gifts. Staff can edit or disable each in Site Settings. Only HTTPS links on donate.stripe.com or buy.stripe.com are accepted. Payment details, subscription management and authoritative donation records stay in the FWB Stripe account; the website does not collect payment details or assert donation success. No secret key is required. If adding website-side donation tracking or custom fulfillment, implement signed Stripe webhooks (including subscription and delayed-payment events) with a restricted server-side key stored in Cloudflare secrets, never in the repository.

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
