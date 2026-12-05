# RESET CLINIC — lead cohort revenue analytics

## Staging D1 verified — 2026-12-03
- Created empty EU-jurisdiction database `reset-clinic-lead-analytics-staging`
  (UUID `76f0698d-b117-4e0b-93e5-cf52b4fff679`).
- Applied `migrations/0001_lead_analytics.sql` successfully in Cloudflare D1.
- Verified seven application tables and supporting indexes.
- Inserted and queried **synthetic only** December cohort payments:
  December paid 1,800 UAH, January paid 2,500 UAH => cohort 1,800 UAH,
  lifetime 4,300 UAH.
- Removed test rows; database now contains 0 leads, 0 payments, 0 outbox events.
- This D1 is **not bound to production Worker**, contains no clinical records,
  and is not the production source of truth.

**Status:** Phase 1 foundation. No CRM revenue feed, GA4 `purchase` dispatch,
production D1 migration or backfill is enabled by this PR. All original
lead, appointment, CRM webhook, Telegram and GTM behavior is preserved.

## Findings in current repo

- POST `/api/leads` saves each lead to `reset/leads/{id}.json`, using
  Cloudflare R2 in Workers, Vercel Blob or private filesystem as fallbacks.
- CRM integration currently posts `lead.created` to a generic configured
  webhook, but there is no inbound CRM-payment adapter or ledger.
- Cliniccards integration currently creates/retrieves patients and bookings;
  documented Cliniccards API can retrieve payments, but exact endpoint
  response shape must be verified against the clinic's authenticated API.
- Admin leads table reads up to 500 objects; this is not sufficient for a
  complete historical, filterable financial dashboard.
- Site already pushes `generate_lead` to GTM via `MarketingTracking`.
  Do **not** duplicate this event in GA4 without auditing GTM settings.

## Accounting rules

1. Lead cohort = calendar month of `created_at` **in Europe/Kyiv**.
2. Cohort revenue = confirmed payments matched to exactly one lead where
   payment month in Europe/Kyiv is the **same** as its lead cohort.
3. Later payments remain visible as LTV but are not cohort revenue or
   eligible cohort GA4 purchases.
4. Deduplicate by `provider + crm_payment_id`; prefer matching by lead ID,
   then booked visit, then verified patient mapping. Never attribute a
   payment to multiple leads. Ambiguous phone-only matches require review.
5. Model UAH as integer kopiykas; display converted UAH at presentation time.
6. Once a month is closed, freeze a snapshot. Late payment corrections
   require an explicit audited adjustment rather than silently rewriting it.
7. Handle refunded/void payments with the provider's exact semantics,
   verified before financial reporting.

## Migration & rollout

- `migrations/0001_lead_analytics.sql` is the independent proposed
  **D1** migration for indexed cohort reporting, payments, visits, sync
  history, review queue, event outbox and month closures.
- Existing R2 lead JSON schema evolves safely with optional
  `entry_page`, `ga_client_id`, `ga_session_id` fields; historical leads
  remain readable. No destructive R2 migration is required.
- Before applying D1: provision a dedicated database, add its binding to
  `wrangler.jsonc`, back up R2, and run read-only compatibility checks.
- Implement an authenticated Cliniccards payment adapter only after the
  API schema is inspected. Run daily sync with pagination, stable IDs,
  rate-limits and retry/backoff.
- Backfill with no GA4 event replay for payments older than 72h.
- Build an admin mini-CRM against indexed D1 queries: month/UTM/service
  filters, sorting, search, revenue and appointment KPIs, lead card,
  payment timeline and XLSX/CSV exports.
- Run D1 outbox delivery asynchronously and idempotently, with retry and
  validation debug endpoint. Use short sanitized provider errors; never
  log contacts or medical notes.

## GA4 requirements and policy

- Configure `NEXT_PUBLIC_GA4_MEASUREMENT_ID=G-XXXXXXXXXX` to select the
  correct session cookie if multiple GA4 streams are present. Leave the
  field empty if not known; no session ID is safer than a false match.
- Configure server-only `GA4_API_SECRET` and measurement ID in Worker
  secrets/vars only when the integration is validated and enabled.
- Real `purchase` must carry CRM payment ID as `transaction_id`, actual
  paid timestamp (only within 72h), amount and UAH currency.
- A payment received on December 12 for a lead from December 1 is booked
  to the December cohort *in D1*. GA4 transaction event date is **Dec 12**,
  never fraudulently retimestamped to December 1.
- GA4 attribution to the December 1 acquisition session **cannot be
  guaranteed** after 11 days; historical cohort revenue belongs in D1.
- Do NOT send PII (name, phone, email), diagnosis, treatment,
  sensitive service names or contact-form notes to GA4. If medical
  privacy policy prohibits lead-level purchase events altogether, keep
  GA4 aggregate-only, and treat the admin CRM as source of truth.
- Register non-sensitive GA4 event-scoped custom dimensions only after
  privacy review: `lead_cohort_month`, `lead_source`, `lead_medium`.
- Backward compatibility: if the GA cookies are absent, attribution fields
  remain null; never generate identifiers to bypass consent.

## Live activation checklist

1. Confirm provider of record for payments and access to read-only API.
2. Confirm clinic's payment status/refund semantics, currency and timezone.
3. Confirm GA4 stream identifier, consent setup and policy review.
4. Create and migrate D1 in a controlled deployment, then backfill and
   reconcile historical records before enabling reporting and event sending.
