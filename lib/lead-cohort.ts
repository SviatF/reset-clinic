/**
 * Canonical revenue accounting rules for the RESET lead cohort, independent
 * of the payment import adapter and reporting UI.
 * All timestamps are parsed as instants; month boundaries use Europe/Kyiv.
 */
export const CLINIC_TIME_ZONE = "Europe/Kyiv";

const monthFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: CLINIC_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
});

export function kyivMonth(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (!Number.isFinite(date.getTime())) throw new Error("Invalid timestamp");
  const parts = monthFormatter.formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  if (!year || !month) throw new Error("Cannot determine Kyiv month");
  return `${year}-${month}`;
}

export type ReconciledPayment = {
  /** Stable globally unique CRM payment identifier. */
  id: string;
  /** ISO 8601 instant (with offset or Z), never date-only. */
  paidAt: string;
  /** Amount in integer kopiykas to avoid floating-point currency drift. */
  amountKopiykas: number;
  currency: "UAH";
  /** Must be verified against CRM source, not inferred from the lead. */
  status: "paid" | "refunded" | "void";
  source: "cliniccards" | "other_crm";
  visitId?: string | null;
  service?: string | null;
};

export type LeadRevenueTotals = {
  leadMonth: string;
  cohortKopiykas: number;
  laterKopiykas: number;
  lifetimeKopiykas: number;
  cohortPayments: number;
  laterPayments: number;
  paymentsByMonth: Record<string, number>;
};

export function revenueForLead(
  leadCreatedAt: string,
  payments: ReadonlyArray<ReconciledPayment>,
): LeadRevenueTotals {
  const leadMonth = kyivMonth(leadCreatedAt);
  let cohortKopiykas = 0;
  let laterKopiykas = 0;
  let cohortPayments = 0;
  let laterPayments = 0;
  const paymentsByMonth: Record<string, number> = {};
  const seen = new Set<string>();

  for (const payment of payments) {
    if (seen.has(payment.id)) continue;
    seen.add(payment.id);
    if (payment.currency !== "UAH" || payment.status !== "paid" ||
      !Number.isSafeInteger(payment.amountKopiykas) || payment.amountKopiykas <= 0) {
      continue;
    }
    const paymentMonth = kyivMonth(payment.paidAt);
    // Never assign transactions preceding submission to a later lead.
    if (paymentMonth < leadMonth || new Date(payment.paidAt).getTime() < new Date(leadCreatedAt).getTime()) continue;
    paymentsByMonth[paymentMonth] = (paymentsByMonth[paymentMonth] ?? 0) + payment.amountKopiykas;
    if (paymentMonth === leadMonth) {
      cohortKopiykas += payment.amountKopiykas;
      cohortPayments += 1;
    } else if (paymentMonth > leadMonth) {
      laterKopiykas += payment.amountKopiykas;
      laterPayments += 1;
    }
    // Earlier payments cannot be attributed to a lead that did not yet exist.
  }

  return {
    leadMonth,
    cohortKopiykas,
    laterKopiykas,
    lifetimeKopiykas: cohortKopiykas + laterKopiykas,
    cohortPayments,
    laterPayments,
    paymentsByMonth,
  };
}

/** GA4 historical purchase delivery is eligible only within its backdating window. */
export function canBackdateGa4(paidAt: string, now = new Date()): boolean {
  const paid = new Date(paidAt).getTime();
  const age = now.getTime() - paid;
  return Number.isFinite(paid) && age >= 0 && age <= 72 * 60 * 60 * 1000;
}
