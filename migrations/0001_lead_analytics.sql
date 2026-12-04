-- RESET CLINIC lead analytics (Cloudflare D1).
-- Migration file only: DO NOT apply to production until D1 is provisioned and
-- CRM payment response shapes, patient matching and retention are verified.
-- Existing lead intake remains in R2; D1 is the indexed analytics ledger.

CREATE TABLE IF NOT EXISTS lead_attribution (
  lead_id TEXT PRIMARY KEY,
  submitted_at TEXT NOT NULL,              -- UTC ISO 8601 instant
  cohort_month TEXT NOT NULL,              -- YYYY-MM in Europe/Kyiv
  entry_page TEXT,
  form_page TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_content TEXT,
  utm_term TEXT,
  gclid TEXT,
  ga_client_id TEXT,                       -- private, never included in public APIs
  ga_session_id TEXT,
  service_internal TEXT,                   -- private medical info, never sent to GA4
  booking_status TEXT,
  crm_external_id TEXT,
  cliniccards_patient_id TEXT,
  cliniccards_visit_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS lead_attribution_by_month
  ON lead_attribution(cohort_month, submitted_at DESC);
CREATE INDEX IF NOT EXISTS lead_attribution_by_utm
  ON lead_attribution(cohort_month, utm_source, utm_medium, utm_campaign);
CREATE INDEX IF NOT EXISTS lead_attribution_by_patient
  ON lead_attribution(cliniccards_patient_id);
CREATE INDEX IF NOT EXISTS lead_attribution_by_visit
  ON lead_attribution(cliniccards_visit_id);

CREATE TABLE IF NOT EXISTS crm_payments (
  provider TEXT NOT NULL,
  crm_payment_id TEXT NOT NULL,
  lead_id TEXT REFERENCES lead_attribution(lead_id),
  crm_patient_id TEXT,
  crm_visit_id TEXT,
  paid_at TEXT NOT NULL,
  amount_kopiykas INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'UAH',
  status TEXT NOT NULL CHECK (status IN ('paid','refunded','void','pending')),
  match_method TEXT CHECK (match_method IN ('lead_id','visit_id','patient_id','manual')),
  service_internal TEXT,
  first_seen_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (provider, crm_payment_id)
);
CREATE INDEX IF NOT EXISTS crm_payments_by_lead ON crm_payments(lead_id, paid_at);
CREATE INDEX IF NOT EXISTS crm_payments_by_patient ON crm_payments(crm_patient_id, paid_at);
CREATE INDEX IF NOT EXISTS crm_payments_by_visit ON crm_payments(crm_visit_id);
CREATE INDEX IF NOT EXISTS crm_payments_by_date ON crm_payments(paid_at);

CREATE TABLE IF NOT EXISTS crm_visits (
  provider TEXT NOT NULL,
  crm_visit_id TEXT NOT NULL,
  lead_id TEXT REFERENCES lead_attribution(lead_id),
  crm_patient_id TEXT,
  visited_at TEXT,
  status TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (provider, crm_visit_id)
);
CREATE INDEX IF NOT EXISTS crm_visits_by_lead ON crm_visits(lead_id);

CREATE TABLE IF NOT EXISTS crm_sync_runs (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  status TEXT NOT NULL CHECK (status IN ('running','success','failed','partial')),
  cursor TEXT,
  items_read INTEGER NOT NULL DEFAULT 0,
  items_saved INTEGER NOT NULL DEFAULT 0,
  unmatched INTEGER NOT NULL DEFAULT 0,
  retries INTEGER NOT NULL DEFAULT 0,
  error_summary TEXT
);
CREATE INDEX IF NOT EXISTS crm_sync_runs_by_start ON crm_sync_runs(started_at DESC);

CREATE TABLE IF NOT EXISTS crm_match_reviews (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  crm_payment_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  candidate_leads_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL CHECK (status IN ('open','resolved','ignored')),
  reviewed_by TEXT,
  reviewed_at TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(provider, crm_payment_id)
);

CREATE TABLE IF NOT EXISTS ga4_outbox (
  id TEXT PRIMARY KEY,
  event_name TEXT NOT NULL CHECK (event_name IN ('send_form','purchase')),
  lead_id TEXT NOT NULL REFERENCES lead_attribution(lead_id),
  provider TEXT,
  crm_payment_id TEXT,
  source_timestamp TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','sent','retry','skipped','error')),
  skip_reason TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt_at TEXT,
  last_http_status INTEGER,
  last_error TEXT,
  sent_at TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(event_name, provider, crm_payment_id)
);
CREATE INDEX IF NOT EXISTS ga4_outbox_due ON ga4_outbox(status, next_attempt_at);

CREATE TABLE IF NOT EXISTS lead_month_closures (
  cohort_month TEXT PRIMARY KEY,
  closed_at TEXT NOT NULL,
  closed_by TEXT NOT NULL,
  payment_count INTEGER NOT NULL,
  revenue_kopiykas INTEGER NOT NULL,
  source_sync_run_id TEXT,
  notes TEXT
);
-- Monthly totals MUST use lead_attribution.cohort_month and the local Kyiv
-- month of crm_payments.paid_at; matching by UTC YYYY-MM can shift boundary dates.
-- Closed month results are frozen; later corrections require a separate audit.
