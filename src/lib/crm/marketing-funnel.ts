import type { LeadStage, QualificationStatus, SiteVisitInfo } from "@/data/crm-data";

export const BRIDGE_TIMEZONE = "Asia/Kolkata";
const IST_OFFSET = "+05:30";
const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface BridgeLeadRow {
  id: string;
  source: string | null;
  stage: LeadStage;
  qualification: QualificationStatus;
  project: string | null;
  created_at: string | null;
  assigned_at: string | null;
  site_visit: SiteVisitInfo | null;
  campaign_id: string | null;
  campaign_name: string | null;
  adset_id: string | null;
  adset_name: string | null;
  ad_id: string | null;
  ad_name: string | null;
  form_id: string | null;
  form_name: string | null;
}

export interface FunnelCounts {
  newLeads: number;
  qualifiedLeads: number;
  visitsScheduled: number;
  visitsCompleted: number;
  bookings: number;
}

export interface CampaignFunnelRow extends FunnelCounts {
  campaignId: string | null;
  campaignName: string;
  source: string | null;
  project: string | null;
}

export interface SourceFunnelRow extends FunnelCounts {
  source: string;
}

export interface DateFunnelRow extends FunnelCounts {
  date: string;
}

export type BridgeDateField = "created" | "visit";

export interface MarketingFunnelFilters {
  from: string | null;
  to: string | null;
  fromIso: string | null;
  toIso: string | null;
  dateField: BridgeDateField;
  campaignId: string | null;
  campaignName: string | null;
  adsetId: string | null;
  adId: string | null;
  formId: string | null;
  source: string | null;
  project: string | null;
}

export interface MarketingFunnelResponse extends FunnelCounts {
  totalLeads: number;
  notInterested: number;
  stageCounts: Record<string, number>;
  filters: {
    from: string | null;
    to: string | null;
    dateField: BridgeDateField;
    timezone: string;
    campaignId: string | null;
    campaignName: string | null;
    adsetId: string | null;
    adId: string | null;
    formId: string | null;
    source: string | null;
    project: string | null;
  };
  byCampaign: CampaignFunnelRow[];
  bySource: SourceFunnelRow[];
  byDate: DateFunnelRow[];
  generatedAt: string;
}

const IST_DATE_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: BRIDGE_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function isValidCalendarDate(dateStr: string): boolean {
  if (!DATE_ONLY_RE.test(dateStr)) return false;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function parseDateBound(
  raw: string | null,
  bound: "start" | "end",
): { dateKey: string; iso: string } | { error: string } | null {
  if (!raw || !raw.trim()) return null;
  const value = raw.trim();

  if (DATE_ONLY_RE.test(value)) {
    if (!isValidCalendarDate(value)) {
      return { error: `Invalid calendar date: ${value}` };
    }
    const iso =
      bound === "start"
        ? `${value}T00:00:00.000${IST_OFFSET}`
        : `${value}T23:59:59.999${IST_OFFSET}`;
    return { dateKey: value, iso };
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return { error: `Invalid date format: ${value}. Use YYYY-MM-DD or ISO-8601.` };
  }
  return {
    dateKey: IST_DATE_FMT.format(parsed),
    iso: parsed.toISOString(),
  };
}

function firstParam(params: URLSearchParams, keys: string[]): string | null {
  for (const key of keys) {
    const val = params.get(key)?.trim();
    if (val) return val;
  }
  return null;
}

export function parseMarketingFunnelFilters(
  params: URLSearchParams,
): { ok: true; filters: MarketingFunnelFilters } | { ok: false; error: string } {
  const rawFrom = firstParam(params, ["from", "startDate", "dateFrom"]);
  const rawTo = firstParam(params, ["to", "endDate", "dateTo"]);

  const parsedFrom = parseDateBound(rawFrom, "start");
  if (parsedFrom && "error" in parsedFrom) {
    return { ok: false, error: `Invalid 'from' parameter: ${parsedFrom.error}` };
  }

  const parsedTo = parseDateBound(rawTo, "end");
  if (parsedTo && "error" in parsedTo) {
    return { ok: false, error: `Invalid 'to' parameter: ${parsedTo.error}` };
  }

  if (parsedFrom && parsedTo && parsedFrom.dateKey > parsedTo.dateKey) {
    return {
      ok: false,
      error: "'from' date cannot be after 'to' date.",
    };
  }

  const rawDateField = params.get("dateField")?.trim().toLowerCase();
  let dateField: BridgeDateField = "created";
  if (rawDateField === "visit") {
    dateField = "visit";
  } else if (rawDateField && rawDateField !== "created") {
    return {
      ok: false,
      error: "Invalid 'dateField' parameter. Use 'created' or 'visit'.",
    };
  }

  return {
    ok: true,
    filters: {
      from: parsedFrom?.dateKey ?? null,
      to: parsedTo?.dateKey ?? null,
      fromIso: parsedFrom?.iso ?? null,
      toIso: parsedTo?.iso ?? null,
      dateField,
      campaignId: firstParam(params, ["campaignId", "campaign_id"]),
      campaignName: firstParam(params, ["campaignName", "campaign_name", "campaign"]),
      adsetId: firstParam(params, ["adsetId", "adset_id"]),
      adId: firstParam(params, ["adId", "ad_id"]),
      formId: firstParam(params, ["formId", "form_id"]),
      source: firstParam(params, ["source"]),
      project: firstParam(params, ["project"]),
    },
  };
}

export function toIstDateKey(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (DATE_ONLY_RE.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return IST_DATE_FMT.format(parsed);
}

function getRowDateKey(row: BridgeLeadRow, field: BridgeDateField): string | null {
  if (field === "visit") {
    return toIstDateKey(row.site_visit?.date);
  }
  return toIstDateKey(row.created_at) ?? toIstDateKey(row.assigned_at);
}

function emptyCounts(): FunnelCounts {
  return {
    newLeads: 0,
    qualifiedLeads: 0,
    visitsScheduled: 0,
    visitsCompleted: 0,
    bookings: 0,
  };
}

function classifyLead(row: BridgeLeadRow) {
  const visitStatus = row.site_visit?.status ?? "None";
  const isBooked = row.stage === "Booked";
  const isVisitCompleted =
    row.stage === "Visit Done" || isBooked || visitStatus === "Completed";
  const isVisitScheduled =
    row.stage === "Visit Scheduled" ||
    isVisitCompleted ||
    visitStatus === "Scheduled" ||
    visitStatus === "Rescheduled";
  const isQualified =
    row.stage === "Qualified" ||
    isVisitScheduled ||
    row.qualification === "Hot";

  return {
    isQualified,
    isVisitScheduled,
    isVisitCompleted,
    isBooked,
    isNotInterested: row.stage === "Not Interested",
  };
}

function incrementCounts(
  target: FunnelCounts,
  flags: ReturnType<typeof classifyLead>,
) {
  target.newLeads += 1;
  if (flags.isQualified) target.qualifiedLeads += 1;
  if (flags.isVisitScheduled) target.visitsScheduled += 1;
  if (flags.isVisitCompleted) target.visitsCompleted += 1;
  if (flags.isBooked) target.bookings += 1;
}

export function matchesMarketingFilters(
  row: BridgeLeadRow,
  filters: MarketingFunnelFilters,
): boolean {
  const dateKey = getRowDateKey(row, filters.dateField);
  if (filters.from && (!dateKey || dateKey < filters.from)) return false;
  if (filters.to && (!dateKey || dateKey > filters.to)) return false;

  if (
    filters.campaignId &&
    (row.campaign_id ?? "").toLowerCase() !== filters.campaignId.toLowerCase()
  ) {
    return false;
  }

  if (filters.campaignName) {
    const haystack = (row.campaign_name ?? "").toLowerCase();
    if (!haystack.includes(filters.campaignName.toLowerCase())) return false;
  }

  if (
    filters.adsetId &&
    (row.adset_id ?? "").toLowerCase() !== filters.adsetId.toLowerCase()
  ) {
    return false;
  }

  if (
    filters.adId &&
    (row.ad_id ?? "").toLowerCase() !== filters.adId.toLowerCase()
  ) {
    return false;
  }

  if (
    filters.formId &&
    (row.form_id ?? "").toLowerCase() !== filters.formId.toLowerCase()
  ) {
    return false;
  }

  if (
    filters.source &&
    (row.source ?? "").toLowerCase() !== filters.source.toLowerCase()
  ) {
    return false;
  }

  if (
    filters.project &&
    (row.project ?? "").toLowerCase() !== filters.project.toLowerCase()
  ) {
    return false;
  }

  return true;
}

export function buildMarketingFunnel(
  rows: BridgeLeadRow[],
  filters: MarketingFunnelFilters,
  generatedAt: string = new Date().toISOString(),
): MarketingFunnelResponse {
  const totals = emptyCounts();
  let notInterested = 0;
  const stageCounts: Record<string, number> = {};
  const byCampaignMap = new Map<string, CampaignFunnelRow>();
  const bySourceMap = new Map<string, SourceFunnelRow>();
  const byDateMap = new Map<string, DateFunnelRow>();

  for (const row of rows) {
    if (!matchesMarketingFilters(row, filters)) continue;

    const flags = classifyLead(row);
    incrementCounts(totals, flags);
    if (flags.isNotInterested) notInterested += 1;

    stageCounts[row.stage] = (stageCounts[row.stage] ?? 0) + 1;

    const campaignId = row.campaign_id?.trim() || null;
    const campaignName = row.campaign_name?.trim() || "(No Campaign)";
    const campaignKey = campaignId
      ? `id:${campaignId.toLowerCase()}`
      : `name:${campaignName.toLowerCase()}|src:${(row.source ?? "").toLowerCase()}`;

    let campaignBucket = byCampaignMap.get(campaignKey);
    if (!campaignBucket) {
      campaignBucket = {
        campaignId,
        campaignName,
        source: row.source ?? null,
        project: row.project ?? null,
        ...emptyCounts(),
      };
      byCampaignMap.set(campaignKey, campaignBucket);
    }
    incrementCounts(campaignBucket, flags);

    const sourceLabel = row.source?.trim() || "Unknown";
    let sourceBucket = bySourceMap.get(sourceLabel);
    if (!sourceBucket) {
      sourceBucket = { source: sourceLabel, ...emptyCounts() };
      bySourceMap.set(sourceLabel, sourceBucket);
    }
    incrementCounts(sourceBucket, flags);

    const dateKey = getRowDateKey(row, filters.dateField);
    if (dateKey) {
      let dateBucket = byDateMap.get(dateKey);
      if (!dateBucket) {
        dateBucket = { date: dateKey, ...emptyCounts() };
        byDateMap.set(dateKey, dateBucket);
      }
      incrementCounts(dateBucket, flags);
    }
  }

  const byCampaign = Array.from(byCampaignMap.values()).sort(
    (a, b) =>
      b.newLeads - a.newLeads ||
      b.bookings - a.bookings ||
      a.campaignName.localeCompare(b.campaignName),
  );

  const bySource = Array.from(bySourceMap.values()).sort(
    (a, b) => b.newLeads - a.newLeads || a.source.localeCompare(b.source),
  );

  const byDate = Array.from(byDateMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date),
  );

  return {
    ...totals,
    totalLeads: totals.newLeads,
    notInterested,
    stageCounts,
    filters: {
      from: filters.from,
      to: filters.to,
      dateField: filters.dateField,
      timezone: BRIDGE_TIMEZONE,
      campaignId: filters.campaignId,
      campaignName: filters.campaignName,
      adsetId: filters.adsetId,
      adId: filters.adId,
      formId: filters.formId,
      source: filters.source,
      project: filters.project,
    },
    byCampaign,
    bySource,
    byDate,
    generatedAt,
  };
}
