export function addMonths(date: string, months: number) {
  const d = new Date(date + "T00:00:00Z");
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
  ).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString().slice(0, 10);
}
export function daysRemaining(end: string, now = new Date()) {
  const today = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  return Math.round((Date.parse(end + "T00:00:00Z") - today) / 86400000);
}
export function warrantyStatus(
  end: string,
  now = new Date(),
): "ACTIVE" | "EXPIRING_SOON" | "EXPIRED" | "UNKNOWN" {
  if (!end || Number.isNaN(Date.parse(end))) return "UNKNOWN";
  const days = daysRemaining(end, now);
  return days < 0 ? "EXPIRED" : days <= 30 ? "EXPIRING_SOON" : "ACTIVE";
}
export function canAddAppliance(plan: string, count: number) {
  return plan === "PRO" || count < 12;
}
export function money(amount: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}
export function dateLabel(date: string) {
  if (!date || Number.isNaN(Date.parse(date))) return "Not recorded";
  return new Date(date + "T00:00:00Z").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function coverageDates(
  purchaseDate: string,
  coverage: {
    durationMonths: number;
    startBasis?: string;
    standardMonths?: number;
    startDate?: string;
  },
) {
  const basis = coverage.startBasis || "PURCHASE";
  if (basis === "UNKNOWN") return { startDate: "", endDate: "" };
  const startDate =
    basis === "CUSTOM"
      ? coverage.startDate || ""
      : !purchaseDate
        ? ""
        : basis === "AFTER_STANDARD"
          ? addMonths(purchaseDate, coverage.standardMonths || 0)
          : purchaseDate;
  return {
    startDate,
    endDate: startDate ? addMonths(startDate, coverage.durationMonths) : "",
  };
}
export function coverageBasisLabel(c: {
  startBasis?: string;
  standardMonths?: number;
}) {
  return c.startBasis === "UNKNOWN"
    ? "Start rule not stated"
    : c.startBasis === "CUSTOM"
      ? "Custom start date"
      : c.startBasis === "AFTER_STANDARD"
        ? `After ${c.standardMonths} months of standard coverage`
        : "Starts at purchase";
}

export function coverageStatus(start: string, end: string, now = new Date()) {
  if (!start || !end) return "UNKNOWN" as const;
  if (daysRemaining(start, now) > 0) return "UPCOMING" as const;
  return warrantyStatus(end, now);
}
