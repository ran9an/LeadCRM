import type { ChipColor } from "@/components/base/badges/chip";
import type { OrdersPoint } from "@/components/application/dashboard/orders-chart-card";
import type { RevenuePoint } from "@/components/application/dashboard/revenue-chart-card";

export type LeadStage =
  | "New"
  | "Contacted"
  | "Qualified"
  | "Visit Scheduled"
  | "Visit Done"
  | "Booked"
  | "Not Interested";

export type LeadSource =
  | "Meta Ads"
  | "Google Ads"
  | "Housing.com"
  | "Magicbricks"
  | "99acres"
  | "Website"
  | "WhatsApp"
  | "Social Media"
  | "Referral";

export type QualificationStatus = "Hot" | "Warm" | "Cold" | "Junk" | "Pending";

export type PlotProject = string;

export type ProjectStatus = "Active" | "Pre-Launch" | "Sold Out";

export interface ProjectDetail {
  id: string;
  name: string;
  shortCode?: string;
  routingKeywords?: string[];
  location: string;
  reraNumber: string;
  totalPlots: number;
  availablePlots: number;
  pricePerSqFt: string;
  plotSizes: string[];
  status: ProjectStatus;
  amenities: string[];
  nearbyLocations: string[];
  images: string[];
  googleMapUrl?: string;
  brochureUrl?: string;
  brochureName?: string;
  layoutPlanUrl?: string;
  layoutPlanName?: string;
  highlights: string;
}

export const GENERAL_ENQUIRY_PROJECT: PlotProject = "General Enquiry";

export const DEFAULT_PROJECT_NAMES: PlotProject[] = [
  "Aloka Green County",
  "Bhumika Panorama Enclave Phase I",
];

export type ProjectRoutingMatchType =
  | "ad_id"
  | "adset_id"
  | "campaign_id"
  | "form_id"
  | "url_domain"
  | "keyword";

export interface ProjectRoutingRule {
  id: string;
  matchType: ProjectRoutingMatchType;
  matchValue: string;
  project: string;
  plotSize?: PlotSizePref;
  label?: string;
}

export type ProjectRoutingFallbackMode = "general_enquiry" | "default_project";

export interface ProjectRoutingConfig {
  fallbackMode: ProjectRoutingFallbackMode;
  fallbackProject: string;
  rules: ProjectRoutingRule[];
}

export const DEFAULT_PROJECT_ROUTING_CONFIG: ProjectRoutingConfig = {
  fallbackMode: "general_enquiry",
  fallbackProject: "Aloka Green County",
  rules: [
    {
      id: "rule-c24-agc",
      matchType: "campaign_id",
      matchValue: "120249533016440543",
      label: "C24 | Traffic | Retargetting | Oct 17",
      project: "Aloka Green County",
    },
    {
      id: "rule-c32-agc",
      matchType: "campaign_id",
      matchValue: "120249870111410543",
      label: "C32 | Leads | Instant Form | Bangalore | Nov 06",
      project: "Aloka Green County",
    },
    {
      id: "rule-c33-agc",
      matchType: "campaign_id",
      matchValue: "120249899756820543",
      label: "C33 | Leads | Whatsapp | Bangalore | Nov 08",
      project: "Aloka Green County",
    },
    {
      id: "rule-c41-bp1",
      matchType: "campaign_id",
      matchValue: "120250209910310543",
      label: "C41 | Leads | BhumikaP1 | Whatsapp | Nov 27",
      project: "Bhumika Panorama Enclave Phase I",
    },
  ],
};

export type PlotSizePref =
  | "30×40 (1200 sq.ft)"
  | "30×45 (1350 sq.ft)"
  | "30×50 (1500 sq.ft)"
  | "40×60 (2400 sq.ft)"
  | "50×80 (4000 sq.ft)"
  | "Corner Plot";

export type SiteVisitStatus =
  | "None"
  | "Scheduled"
  | "Completed"
  | "Rescheduled"
  | "No Show";

export type CallDisposition =
  | "Not Called Yet"
  | "Basic Discussion"
  | "Detailed Discussion"
  | "Details / Brochure Shared"
  | "Site Visit Confirmed"
  | "Callback Requested"
  | "Ringing / No Answer"
  | "Busy / Call Disconnected"
  | "Switched Off"
  | "Invalid / Wrong Number"
  | "Broker / Non-Buyer"
  | "Not Interested";

export const CALL_DISPOSITIONS: CallDisposition[] = [
  "Not Called Yet",
  "Basic Discussion",
  "Detailed Discussion",
  "Details / Brochure Shared",
  "Site Visit Confirmed",
  "Callback Requested",
  "Ringing / No Answer",
  "Busy / Call Disconnected",
  "Switched Off",
  "Invalid / Wrong Number",
  "Broker / Non-Buyer",
  "Not Interested",
];

export interface SiteVisitInfo {
  status: SiteVisitStatus;
  date?: string;
  time?: string;
  project?: PlotProject;
  pickupRequired?: boolean;
}

export interface SalesRep {
  id: string;
  name: string;
  email: string;
  role: "Sales Representative";
  company: string;
  initials: string;
  avatarColor: "neutral" | "blue" | "lime" | "pink";
  avatarUrl?: string;
  assignedProjects: PlotProject[];
  isActive: boolean;
  roundRobinEnabled: boolean;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "Admin";
  company: string;
  initials: string;
  avatarColor: "neutral" | "blue" | "lime" | "pink";
  avatarUrl?: string;
}

export interface LeadActivity {
  id: string;
  leadId: string;
  actorId?: string;
  actorName: string;
  actionType: string;
  summary: string;
  createdAt: string;
}

export interface WebhookEvent {
  id: string;
  source: string;
  leadName: string;
  phone: string;
  project: string;
  status: "created" | "deduplicated" | "error";
  leadId?: string;
  message: string;
  createdAt: string;
}

export type CrmUser = SalesRep | AdminUser;

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  address?: string;
  source: LeadSource;
  stage: LeadStage;
  qualification: QualificationStatus;
  project: PlotProject;
  plotSize: PlotSizePref;
  assignedTo: string;
  assignedBy: string;
  assignedAt: string;
  lastCallOutcome: CallDisposition;
  lastContact: string;
  nextFollowUp: string;
  followUpUrgency: "Overdue" | "Due Today" | "Upcoming" | "None";
  siteVisit: SiteVisitInfo;
  notes: string;
  avatarColor: "neutral" | "blue" | "lime" | "pink";
  createdAt?: string;
  updatedAt?: string;
  campaignId?: string;
  campaignName?: string;
  adsetId?: string;
  adsetName?: string;
  adId?: string;
  adName?: string;
  formId?: string;
  formName?: string;
  placement?: string;
  notInterestedReason?: string;
  metaLeadgenId?: string;
  ctwaClid?: string;
  fbc?: string;
  fbp?: string;
  eventSourceUrl?: string;
  clientIpAddress?: string;
  clientUserAgent?: string;
  assignedRepName?: string;
  repeatCount?: number;
  lastRepeatAt?: string;
  lastRepeatSource?: string;
  previousSources?: string[];
}

export const NOT_INTERESTED_REASONS = [
  "Location / Distance Issue",
  "Pricing / Budget Mismatch",
  "Legality / Approval Doubt",
  "Looking Outside Bengaluru",
  "Purchased Elsewhere",
  "Looking for Flat / Apartment (Not Plot)",
  "Not Looking Anymore / Casual Inquiry",
  "Unreachable / Invalid Number",
  "Other",
] as const;

export type NotInterestedReasonOption = (typeof NOT_INTERESTED_REASONS)[number];

export interface MetaCapiStageToggles {
  sendLeadOnCapture: boolean;
  sendQualifiedOnHotOrQualified: boolean;
  sendScheduleOnVisitScheduled: boolean;
  sendVisitDone: boolean;
  sendPurchaseOnBooked: boolean;
  sendDisqualifiedOnNotInterested: boolean;
}

export interface MetaCapiConfig {
  enabled: boolean;
  pixelId: string;
  capiAccessToken?: string;
  testEventCode?: string;
  projectValues: Record<string, number>;
  stageToggles: MetaCapiStageToggles;
}

export const DEFAULT_META_CAPI_CONFIG: MetaCapiConfig = {
  enabled: true,
  pixelId: "1967459823851800",
  capiAccessToken: "",
  testEventCode: "",
  projectValues: {
    "Aloka Green County": 3660000,
    "Bhumika Panorama Enclave Phase I": 4198000,
  },
  stageToggles: {
    sendLeadOnCapture: true,
    sendQualifiedOnHotOrQualified: true,
    sendScheduleOnVisitScheduled: true,
    sendVisitDone: true,
    sendPurchaseOnBooked: true,
    sendDisqualifiedOnNotInterested: true,
  },
};

export interface MetaCapiEventLog {
  id: string;
  leadId?: string;
  datasetId: string;
  eventName: string;
  actionSource: string;
  eventId: string;
  status: "sent" | "failed" | "skipped";
  httpStatus?: number;
  eventsReceived?: number;
  fbtraceId?: string;
  errorMessage?: string;
  createdAt: string;
}

export interface FollowUpReminder {
  id: string;
  assignedTo: string;
  leadId: string;
  leadName: string;
  phone: string;
  project: PlotProject;
  source: LeadSource;
  type: "call" | "site-visit" | "whatsapp" | "callback";
  title: string;
  dueLabel: "Overdue" | "Today" | "Tomorrow" | "Upcoming";
  time: string;
  urgent?: boolean;
  completed?: boolean;
}

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, "").slice(-10);
}

let leadIdSeq = 0;

export function generateLeadId(index?: number): string {
  const stamp = Date.now().toString().slice(-6);
  const seq =
    index !== undefined
      ? String(Math.abs(Math.floor(index)) % 10000).padStart(4, "0")
      : String((leadIdSeq = (leadIdSeq + 1) % 10000)).padStart(4, "0");
  const rand = String(Math.floor(10 + Math.random() * 89));
  return `LD-${stamp}${seq}${rand}`;
}

export function matchesLeadQuery(lead: Lead, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const qDigits = q.replace(/\D/g, "");
  return (
    lead.name.toLowerCase().includes(q) ||
    lead.phone.toLowerCase().includes(q) ||
    (qDigits.length >= 3 && lead.phone.replace(/\D/g, "").includes(qDigits)) ||
    lead.email.toLowerCase().includes(q) ||
    lead.project.toLowerCase().includes(q) ||
    lead.city.toLowerCase().includes(q) ||
    (lead.address ?? "").toLowerCase().includes(q) ||
    (lead.campaignId ?? "").toLowerCase().includes(q) ||
    (lead.campaignName ?? "").toLowerCase().includes(q) ||
    (lead.adId ?? "").toLowerCase().includes(q) ||
    (lead.adName ?? "").toLowerCase().includes(q) ||
    (lead.placement ?? "").toLowerCase().includes(q) ||
    lead.id.toLowerCase().includes(q)
  );
}

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Builds live 12-month site visit and qualified lead charts from real leads. */
export function buildMonthlyTrends(
  leads: Lead[],
  referenceYear = 2026,
): {
  siteVisitsTrend: RevenuePoint[];
  qualifiedLeadsTrend: OrdersPoint[];
} {
  const nowYear = referenceYear;
  const prevYear = nowYear - 1;

  const visitsCurr = Array(12).fill(0) as number[];
  const visitsPrev = Array(12).fill(0) as number[];
  const qualCurr = Array(12).fill(0) as number[];
  const qualPrev = Array(12).fill(0) as number[];

  for (const lead of leads) {
    if (!lead.createdAt) continue;
    const dt = new Date(lead.createdAt);
    if (Number.isNaN(dt.getTime())) continue;
    const yr = dt.getFullYear();
    const m = dt.getMonth();

    const isVisitDone =
      lead.siteVisit.status === "Completed" ||
      lead.stage === "Visit Done" ||
      lead.stage === "Booked";

    const isQualifiedOrBeyond =
      lead.stage === "Qualified" ||
      lead.stage === "Visit Scheduled" ||
      lead.stage === "Visit Done" ||
      lead.stage === "Booked" ||
      lead.qualification === "Hot" ||
      lead.qualification === "Warm";

    if (yr === nowYear) {
      if (isVisitDone) visitsCurr[m] += 1;
      if (isQualifiedOrBeyond) qualCurr[m] += 1;
    } else if (yr === prevYear) {
      if (isVisitDone) visitsPrev[m] += 1;
      if (isQualifiedOrBeyond) qualPrev[m] += 1;
    }
  }

  return {
    siteVisitsTrend: MONTH_LABELS.map((label, i) => ({
      label,
      current: visitsCurr[i],
      previous: visitsPrev[i],
    })),
    qualifiedLeadsTrend: MONTH_LABELS.map((label, i) => ({
      label,
      current: qualCurr[i],
      previous: qualPrev[i],
    })),
  };
}

export const STAGE_CONFIG: Record<
  LeadStage,
  { label: string; chipColor: ChipColor }
> = {
  New: { label: "New", chipColor: "blue" },
  Contacted: { label: "Contacted", chipColor: "cyan" },
  Qualified: { label: "Qualified", chipColor: "purple" },
  "Visit Scheduled": { label: "Visit Scheduled", chipColor: "orange" },
  "Visit Done": { label: "Visit Done", chipColor: "yellow" },
  Booked: { label: "Booked", chipColor: "lime" },
  "Not Interested": { label: "Not Interested", chipColor: "rose" },
};

export const QUALIFICATION_CONFIG: Record<
  QualificationStatus,
  { label: string; chipColor: ChipColor }
> = {
  Hot: { label: "Hot", chipColor: "rose" },
  Warm: { label: "Warm", chipColor: "orange" },
  Cold: { label: "Cold", chipColor: "cyan" },
  Junk: { label: "Junk", chipColor: "purple" },
  Pending: { label: "Pending", chipColor: "neutral" },
};

export const SOURCE_CONFIG: Record<LeadSource, ChipColor> = {
  "Meta Ads": "blue",
  "Google Ads": "purple",
  "Housing.com": "orange",
  Magicbricks: "rose",
  "99acres": "cyan",
  Website: "lime",
  WhatsApp: "lime",
  "Social Media": "purple",
  Referral: "yellow",
};

export const VISIT_STATUS_CONFIG: Record<SiteVisitStatus, ChipColor> = {
  None: "neutral",
  Scheduled: "orange",
  Completed: "lime",
  Rescheduled: "yellow",
  "No Show": "rose",
};

export type LeadDatePreset =
  | "all"
  | "today"
  | "yesterday"
  | "7d"
  | "30d"
  | "this_month"
  | "last_month"
  | "custom";

export type LeadDateField = "created" | "visit";

export interface DateBounds {
  startDate: string; // YYYY-MM-DD (inclusive)
  endDate: string; // YYYY-MM-DD (inclusive)
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function dateToKey(dt: Date): string {
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

export function toLocalDateKey(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const isoPrefix = /^(\d{4}-\d{2}-\d{2})T/.exec(trimmed);
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return dateToKey(parsed);
  }
  return isoPrefix ? isoPrefix[1] : null;
}

export function getLeadDateKey(lead: Lead, field: LeadDateField = "created"): string | null {
  if (field === "visit") {
    return toLocalDateKey(lead.siteVisit?.date);
  }
  return toLocalDateKey(lead.createdAt) ?? toLocalDateKey(lead.assignedAt);
}

export function getLeadDateEpochMs(lead: Lead, field: LeadDateField = "created"): number {
  const raw =
    field === "visit"
      ? lead.siteVisit?.date
      : lead.createdAt || lead.assignedAt;
  if (!raw) return 0;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
}

const SHORT_DATE_FMT = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function formatLeadDateShort(raw?: string): string {
  const key = toLocalDateKey(raw);
  if (!key) return raw?.trim() || "—";
  const [y, m, d] = key.split("-").map(Number);
  return SHORT_DATE_FMT.format(new Date(y, m - 1, d));
}

export function resolveDatePresetBounds(
  preset: LeadDatePreset,
  customRange: DateBounds | null,
  referenceDate: Date | null = null,
): DateBounds | null {
  if (preset === "all") return null;
  if (preset === "custom") return customRange;
  if (!referenceDate) return null;

  const base = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );

  if (preset === "today") {
    const key = dateToKey(base);
    return { startDate: key, endDate: key };
  }
  if (preset === "yesterday") {
    const yest = new Date(base);
    yest.setDate(yest.getDate() - 1);
    const key = dateToKey(yest);
    return { startDate: key, endDate: key };
  }
  if (preset === "7d") {
    const start = new Date(base);
    start.setDate(start.getDate() - 6);
    return { startDate: dateToKey(start), endDate: dateToKey(base) };
  }
  if (preset === "30d") {
    const start = new Date(base);
    start.setDate(start.getDate() - 29);
    return { startDate: dateToKey(start), endDate: dateToKey(base) };
  }
  if (preset === "this_month") {
    const start = new Date(base.getFullYear(), base.getMonth(), 1);
    const end = new Date(base.getFullYear(), base.getMonth() + 1, 0);
    return { startDate: dateToKey(start), endDate: dateToKey(end) };
  }
  if (preset === "last_month") {
    const start = new Date(base.getFullYear(), base.getMonth() - 1, 1);
    const end = new Date(base.getFullYear(), base.getMonth(), 0);
    return { startDate: dateToKey(start), endDate: dateToKey(end) };
  }
  return null;
}

export function filterLeadsByDateRange(
  leads: Lead[],
  bounds: DateBounds | null,
  field: LeadDateField = "created",
): Lead[] {
  if (!bounds) return leads;
  const { startDate, endDate } = bounds;
  return leads.filter((lead) => {
    const key = getLeadDateKey(lead, field);
    if (!key) return false;
    return key >= startDate && key <= endDate;
  });
}
