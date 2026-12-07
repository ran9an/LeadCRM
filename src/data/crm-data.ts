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
  | "Referral";

export type QualificationStatus = "Hot" | "Warm" | "Cold" | "Pending";

export type PlotProject = string;

export type ProjectStatus = "Active" | "Pre-Launch" | "Sold Out";

export interface ProjectDetail {
  id: string;
  name: string;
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

export const DEFAULT_PROJECT_NAMES: PlotProject[] = [
  "Aloka Green County",
  "Bhumika Panorama Enclave Phase I",
];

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
  | "Connected - Interested"
  | "Site Visit Confirmed"
  | "Callback Requested"
  | "Ringing / No Answer"
  | "Switched Off"
  | "Not Interested";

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

export function generateLeadId(index?: number): string {
  const stamp = Date.now().toString().slice(-6);
  const tail =
    index !== undefined
      ? String(index % 100).padStart(2, "0")
      : String(Math.floor(10 + Math.random() * 89));
  return `LD-${stamp}${tail}`;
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
  Referral: "yellow",
};

export const VISIT_STATUS_CONFIG: Record<SiteVisitStatus, ChipColor> = {
  None: "neutral",
  Scheduled: "orange",
  Completed: "lime",
  Rescheduled: "yellow",
  "No Show": "rose",
};
