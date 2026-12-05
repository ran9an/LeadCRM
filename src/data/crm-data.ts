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
  highlights: string;
}

export const INITIAL_PROJECTS: ProjectDetail[] = [
  {
    id: "PRJ-101",
    name: "Greenfield Meadows",
    location: "Sarjapur Road, Bengaluru",
    reraNumber: "PRM/KA/RERA/1251/446/PR/210315/004112",
    totalPlots: 180,
    availablePlots: 34,
    pricePerSqFt: "₹4,850 / sq.ft",
    plotSizes: ["30×40 (1200 sq.ft)", "40×60 (2400 sq.ft)", "50×80 (4000 sq.ft)"],
    status: "Active",
    amenities: ["Clubhouse", "40ft & 30ft Concrete Roads", "Underground Cabling", "24/7 Security"],
    highlights: "Ready-to-register BMRDA/RERA approved plotted layout near IT corridor. East & North corner plots available.",
  },
  {
    id: "PRJ-102",
    name: "Lakeside Enclave",
    location: "Hinjewadi Phase 2, Pune",
    reraNumber: "P52100048912",
    totalPlots: 140,
    availablePlots: 48,
    pricePerSqFt: "₹4,200 / sq.ft",
    plotSizes: ["30×40 (1200 sq.ft)", "40×60 (2400 sq.ft)", "Corner Plot"],
    status: "Pre-Launch",
    amenities: ["Lakeside Promenade", "Gated Community", "Underground Utilities", "Children's Park"],
    highlights: "Phase 2 pre-launch offer with lake-facing corner plots and flexible milestone payment schedule.",
  },
  {
    id: "PRJ-103",
    name: "Oakridge Plots",
    location: "OMR – Kelambakkam, Chennai",
    reraNumber: "TN/01/Layout/0198/2025",
    totalPlots: 120,
    availablePlots: 21,
    pricePerSqFt: "₹3,950 / sq.ft",
    plotSizes: ["30×40 (1200 sq.ft)", "30×50 (1500 sq.ft)"],
    status: "Active",
    amenities: ["Avenue Plantation", "Landscaped Park", "Rainwater Harvesting", "Street Lighting"],
    highlights: "CMDA & RERA approved clear-title villa plots. Park-facing Plot #42 & #44 open for immediate registration.",
  },
  {
    id: "PRJ-104",
    name: "Sunrise Valley",
    location: "Shamshabad – ORR Exit 14, Hyderabad",
    reraNumber: "P02400007341",
    totalPlots: 210,
    availablePlots: 62,
    pricePerSqFt: "₹3,450 / sq.ft",
    plotSizes: ["30×40 (1200 sq.ft)", "40×60 (2400 sq.ft)"],
    status: "Active",
    amenities: ["100ft Main Approach", "Jogging Track", "Overhead Water Tank", "Solar Street Lights"],
    highlights: "HMDA/RERA approved highway-growth corridor plots, 12 mins from RGIA Airport with bank loan tie-ups.",
  },
];

export type PlotSizePref =
  | "30×40 (1200 sq.ft)"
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
  password: string;
  role: "Sales Representative";
  company: string;
  initials: string;
  avatarColor: "neutral" | "blue" | "lime" | "pink";
  assignedProjects: PlotProject[];
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  password: string;
  role: "Admin";
  company: string;
  initials: string;
  avatarColor: "neutral" | "blue" | "lime" | "pink";
}

export type CrmUser = SalesRep | AdminUser;

export const ADMIN_USER: AdminUser = {
  id: "admin-rakesh",
  name: "Rakesh Sharma",
  email: "admin@alokadevelopers.com",
  password: "admin@2026",
  role: "Admin",
  company: "Aloka Developers",
  initials: "RS",
  avatarColor: "neutral",
};

export const SALES_REPS: SalesRep[] = [
  {
    id: "rep-ranjan",
    name: "Ranjan Jena",
    email: "ranjan@alokadevelopers.com",
    password: "aloka@2026",
    role: "Sales Representative",
    company: "Aloka Developers",
    initials: "RJ",
    avatarColor: "blue",
    assignedProjects: ["Greenfield Meadows", "Lakeside Enclave", "Oakridge Plots"],
  },
  {
    id: "rep-arjun",
    name: "Arjun Mehta",
    email: "arjun@alokadevelopers.com",
    password: "aloka@2026",
    role: "Sales Representative",
    company: "Aloka Developers",
    initials: "AM",
    avatarColor: "lime",
    assignedProjects: ["Sunrise Valley", "Lakeside Enclave"],
  },
];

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
  Referral: "yellow",
};

export const VISIT_STATUS_CONFIG: Record<SiteVisitStatus, ChipColor> = {
  None: "neutral",
  Scheduled: "orange",
  Completed: "lime",
  Rescheduled: "yellow",
  "No Show": "rose",
};

/** Monthly site visits completed (current year vs prior year) — count only, no currency. */
export const SITE_VISITS_TREND_DATA: RevenuePoint[] = [
  { label: "Jan", current: 18, previous: 12 },
  { label: "Feb", current: 22, previous: 15 },
  { label: "Mar", current: 27, previous: 19 },
  { label: "Apr", current: 25, previous: 21 },
  { label: "May", current: 31, previous: 22 },
  { label: "Jun", current: 34, previous: 24 },
  { label: "Jul", current: 38, previous: 27 },
  { label: "Aug", current: 36, previous: 29 },
  { label: "Sep", current: 42, previous: 31 },
  { label: "Oct", current: 46, previous: 33 },
  { label: "Nov", current: 49, previous: 35 },
  { label: "Dec", current: 54, previous: 38 },
];

/** Monthly qualified leads handled by the rep (current year vs prior year). */
export const QUALIFIED_LEADS_TREND_DATA: OrdersPoint[] = [
  { label: "Jan", current: 34, previous: 24 },
  { label: "Feb", current: 39, previous: 28 },
  { label: "Mar", current: 46, previous: 32 },
  { label: "Apr", current: 44, previous: 36 },
  { label: "May", current: 52, previous: 39 },
  { label: "Jun", current: 58, previous: 42 },
  { label: "Jul", current: 63, previous: 45 },
  { label: "Aug", current: 61, previous: 48 },
  { label: "Sep", current: 69, previous: 52 },
  { label: "Oct", current: 74, previous: 55 },
  { label: "Nov", current: 78, previous: 58 },
  { label: "Dec", current: 84, previous: 62 },
];

export const INITIAL_LEADS: Lead[] = [
  {
    id: "LD-2041",
    name: "Vikramaditya Rao",
    phone: "+91 98450 23190",
    email: "vikram.rao@gmail.com",
    city: "Bengaluru",
    source: "Magicbricks",
    stage: "Visit Scheduled",
    qualification: "Hot",
    project: "Greenfield Meadows",
    plotSize: "40×60 (2400 sq.ft)",
    assignedTo: "rep-ranjan",
    assignedBy: "Rakesh Sharma",
    assignedAt: "Dec 3, 10:15 AM",
    lastCallOutcome: "Site Visit Confirmed",
    lastContact: "Yesterday, 4:20 PM",
    nextFollowUp: "Today, 11:30 AM",
    followUpUrgency: "Due Today",
    siteVisit: {
      status: "Scheduled",
      date: "Dec 6, 2026",
      time: "10:30 AM",
      project: "Greenfield Meadows",
      pickupRequired: true,
    },
    notes: "Looking for East-facing corner or 40×60 plot near clubhouse. Visiting with family on Sunday.",
    avatarColor: "blue",
  },
  {
    id: "LD-2040",
    name: "Ananya Deshmukh",
    phone: "+91 98201 77412",
    email: "ananya.d@outlook.com",
    city: "Pune",
    source: "Meta Ads",
    stage: "New",
    qualification: "Pending",
    project: "Lakeside Enclave",
    plotSize: "30×40 (1200 sq.ft)",
    assignedTo: "rep-ranjan",
    assignedBy: "Rakesh Sharma",
    assignedAt: "Today, 9:05 AM",
    lastCallOutcome: "Not Called Yet",
    lastContact: "Not contacted",
    nextFollowUp: "Today, 12:00 PM",
    followUpUrgency: "Due Today",
    siteVisit: { status: "None" },
    notes: "Fresh Meta Lead Form inquiry for Phase 2 launch plots. Call within SLA.",
    avatarColor: "pink",
  },
  {
    id: "LD-2039",
    name: "Karthik Subramanian",
    phone: "+91 97909 55103",
    email: "karthik.sub@yahoo.in",
    city: "Chennai",
    source: "Housing.com",
    stage: "Visit Done",
    qualification: "Hot",
    project: "Oakridge Plots",
    plotSize: "30×50 (1500 sq.ft)",
    assignedTo: "rep-ranjan",
    assignedBy: "Rakesh Sharma",
    assignedAt: "Nov 29, 2:30 PM",
    lastCallOutcome: "Connected - Interested",
    lastContact: "Dec 4, 6:00 PM",
    nextFollowUp: "Today, 3:00 PM",
    followUpUrgency: "Due Today",
    siteVisit: {
      status: "Completed",
      date: "Dec 4, 2026",
      time: "4:00 PM",
      project: "Oakridge Plots",
      pickupRequired: false,
    },
    notes: "Completed site visit. Liked Plot #42 & #44. Requested RERA & layout approval documents on WhatsApp.",
    avatarColor: "lime",
  },
  {
    id: "LD-2038",
    name: "Neha Kulkarni",
    phone: "+91 98862 11904",
    email: "neha.kulkarni@gmail.com",
    city: "Bengaluru",
    source: "Google Ads",
    stage: "Qualified",
    qualification: "Warm",
    project: "Greenfield Meadows",
    plotSize: "30×40 (1200 sq.ft)",
    assignedTo: "rep-ranjan",
    assignedBy: "Rakesh Sharma",
    assignedAt: "Dec 2, 11:40 AM",
    lastCallOutcome: "Callback Requested",
    lastContact: "Dec 4, 1:15 PM",
    nextFollowUp: "Yesterday, 5:00 PM",
    followUpUrgency: "Overdue",
    siteVisit: { status: "None" },
    notes: "Asked for layout brochure and road width details. Call back to confirm weekend site visit.",
    avatarColor: "neutral",
  },
  {
    id: "LD-2037",
    name: "Suresh Babu Reddy",
    phone: "+91 99001 44820",
    email: "suresh.reddy@gmail.com",
    city: "Hyderabad",
    source: "99acres",
    stage: "Contacted",
    qualification: "Warm",
    project: "Sunrise Valley",
    plotSize: "40×60 (2400 sq.ft)",
    assignedTo: "rep-arjun",
    assignedBy: "Rakesh Sharma",
    assignedAt: "Dec 1, 4:10 PM",
    lastCallOutcome: "Ringing / No Answer",
    lastContact: "Dec 3, 11:00 AM",
    nextFollowUp: "Today, 4:30 PM",
    followUpUrgency: "Due Today",
    siteVisit: { status: "None" },
    notes: "First call connected briefly; requested call after 4 PM. Try again today.",
    avatarColor: "blue",
  },
  {
    id: "LD-2036",
    name: "Priyanka Menon",
    phone: "+91 98950 31877",
    email: "priyanka.m@gmail.com",
    city: "Kochi",
    source: "Website",
    stage: "Visit Scheduled",
    qualification: "Hot",
    project: "Lakeside Enclave",
    plotSize: "Corner Plot",
    assignedTo: "rep-ranjan",
    assignedBy: "Rakesh Sharma",
    assignedAt: "Nov 30, 9:50 AM",
    lastCallOutcome: "Site Visit Confirmed",
    lastContact: "Dec 4, 10:30 AM",
    nextFollowUp: "Tomorrow, 9:00 AM",
    followUpUrgency: "Upcoming",
    siteVisit: {
      status: "Scheduled",
      date: "Dec 7, 2026",
      time: "11:00 AM",
      project: "Lakeside Enclave",
      pickupRequired: false,
    },
    notes: "NRI buyer visiting India this week. Self-driving to site; send Google Maps pin 2 hours prior.",
    avatarColor: "pink",
  },
  {
    id: "LD-2035",
    name: "Deepak Agarwal",
    phone: "+91 98111 62094",
    email: "deepak.agarwal@live.com",
    city: "Gurugram",
    source: "Referral",
    stage: "Booked",
    qualification: "Hot",
    project: "Greenfield Meadows",
    plotSize: "50×80 (4000 sq.ft)",
    assignedTo: "rep-ranjan",
    assignedBy: "Rakesh Sharma",
    assignedAt: "Nov 22, 12:00 PM",
    lastCallOutcome: "Connected - Interested",
    lastContact: "Dec 2, 3:00 PM",
    nextFollowUp: "Agreement handoff",
    followUpUrgency: "None",
    siteVisit: {
      status: "Completed",
      date: "Nov 28, 2026",
      time: "11:30 AM",
      project: "Greenfield Meadows",
      pickupRequired: true,
    },
    notes: "Plot #18 blocked after site visit. KYC & booking form submitted to Admin.",
    avatarColor: "lime",
  },
  {
    id: "LD-2034",
    name: "Meera Joshi",
    phone: "+91 97654 88210",
    email: "meera.joshi@gmail.com",
    city: "Pune",
    source: "Meta Ads",
    stage: "Contacted",
    qualification: "Cold",
    project: "Sunrise Valley",
    plotSize: "30×40 (1200 sq.ft)",
    assignedTo: "rep-arjun",
    assignedBy: "Rakesh Sharma",
    assignedAt: "Dec 1, 6:20 PM",
    lastCallOutcome: "Switched Off",
    lastContact: "Dec 2, 2:10 PM",
    nextFollowUp: "Dec 7, 11:00 AM",
    followUpUrgency: "Upcoming",
    siteVisit: { status: "None" },
    notes: "Phone unreachable twice. Sent WhatsApp project brochure; awaiting reply.",
    avatarColor: "neutral",
  },
  {
    id: "LD-2033",
    name: "Rohan Chatterjee",
    phone: "+91 98300 91455",
    email: "rohan.c@gmail.com",
    city: "Kolkata",
    source: "Google Ads",
    stage: "Qualified",
    qualification: "Hot",
    project: "Oakridge Plots",
    plotSize: "30×50 (1500 sq.ft)",
    assignedTo: "rep-ranjan",
    assignedBy: "Rakesh Sharma",
    assignedAt: "Dec 2, 3:45 PM",
    lastCallOutcome: "Connected - Interested",
    lastContact: "Dec 4, 5:15 PM",
    nextFollowUp: "Today, 5:30 PM",
    followUpUrgency: "Due Today",
    siteVisit: { status: "Rescheduled", date: "Dec 8, 2026", time: "3:00 PM", project: "Oakridge Plots" },
    notes: "Rescheduled site visit from Friday to Tuesday. Interested in park-facing plot.",
    avatarColor: "blue",
  },
  {
    id: "LD-2032",
    name: "Farhan Siddiqui",
    phone: "+91 98290 73128",
    email: "farhan.siddiqui@gmail.com",
    city: "Hyderabad",
    source: "Magicbricks",
    stage: "Not Interested",
    qualification: "Cold",
    project: "Sunrise Valley",
    plotSize: "30×40 (1200 sq.ft)",
    assignedTo: "rep-arjun",
    assignedBy: "Rakesh Sharma",
    assignedAt: "Nov 27, 1:00 PM",
    lastCallOutcome: "Not Interested",
    lastContact: "Nov 30, 11:45 AM",
    nextFollowUp: "Closed",
    followUpUrgency: "None",
    siteVisit: { status: "No Show" },
    notes: "Looking for ready-to-move villa instead of open plotted land. Marked Not Interested for admin.",
    avatarColor: "neutral",
  },
  {
    id: "LD-2031",
    name: "Sneha Patel",
    phone: "+91 98250 64901",
    email: "sneha.patel@gmail.com",
    city: "Ahmedabad",
    source: "Housing.com",
    stage: "New",
    qualification: "Pending",
    project: "Lakeside Enclave",
    plotSize: "40×60 (2400 sq.ft)",
    assignedTo: "rep-ranjan",
    assignedBy: "Rakesh Sharma",
    assignedAt: "Today, 9:20 AM",
    lastCallOutcome: "Not Called Yet",
    lastContact: "Not contacted",
    nextFollowUp: "Today, 1:00 PM",
    followUpUrgency: "Due Today",
    siteVisit: { status: "None" },
    notes: "Inquired about gated community plots with underground cabling & club amenities.",
    avatarColor: "pink",
  },
  {
    id: "LD-2030",
    name: "Arvind Krishnan",
    phone: "+91 98401 39022",
    email: "arvind.k@gmail.com",
    city: "Chennai",
    source: "Website",
    stage: "Visit Done",
    qualification: "Warm",
    project: "Oakridge Plots",
    plotSize: "30×40 (1200 sq.ft)",
    assignedTo: "rep-arjun",
    assignedBy: "Rakesh Sharma",
    assignedAt: "Nov 26, 10:00 AM",
    lastCallOutcome: "Connected - Interested",
    lastContact: "Dec 3, 4:00 PM",
    nextFollowUp: "Tomorrow, 11:00 AM",
    followUpUrgency: "Upcoming",
    siteVisit: {
      status: "Completed",
      date: "Dec 1, 2026",
      time: "10:00 AM",
      project: "Oakridge Plots",
      pickupRequired: false,
    },
    notes: "Visited site with parents. Comparing Phase 1 vs Phase 2 availability.",
    avatarColor: "lime",
  },
];

export const INITIAL_REMINDERS: FollowUpReminder[] = [
  {
    id: "REM-1",
    assignedTo: "rep-ranjan",
    leadId: "LD-2038",
    leadName: "Neha Kulkarni",
    phone: "+91 98862 11904",
    project: "Greenfield Meadows",
    source: "Google Ads",
    type: "callback",
    title: "Overdue callback — confirm weekend site visit",
    dueLabel: "Overdue",
    time: "Was due Yesterday, 5:00 PM",
    urgent: true,
  },
  {
    id: "REM-2",
    assignedTo: "rep-ranjan",
    leadId: "LD-2040",
    leadName: "Ananya Deshmukh",
    phone: "+91 98201 77412",
    project: "Lakeside Enclave",
    source: "Meta Ads",
    type: "call",
    title: "First qualification call (New Meta Lead)",
    dueLabel: "Today",
    time: "12:00 PM",
    urgent: true,
  },
  {
    id: "REM-3",
    assignedTo: "rep-ranjan",
    leadId: "LD-2031",
    leadName: "Sneha Patel",
    phone: "+91 98250 64901",
    project: "Lakeside Enclave",
    source: "Housing.com",
    type: "call",
    title: "Initial discovery call — Housing.com inquiry",
    dueLabel: "Today",
    time: "1:00 PM",
    urgent: true,
  },
  {
    id: "REM-4",
    assignedTo: "rep-ranjan",
    leadId: "LD-2039",
    leadName: "Karthik Subramanian",
    phone: "+91 97909 55103",
    project: "Oakridge Plots",
    source: "Housing.com",
    type: "whatsapp",
    title: "Share RERA & layout approval copy after site visit",
    dueLabel: "Today",
    time: "3:00 PM",
  },
  {
    id: "REM-5",
    assignedTo: "rep-ranjan",
    leadId: "LD-2041",
    leadName: "Vikramaditya Rao",
    phone: "+91 98450 23190",
    project: "Greenfield Meadows",
    source: "Magicbricks",
    type: "site-visit",
    title: "Site Visit: Greenfield Meadows (Cab pickup)",
    dueLabel: "Tomorrow",
    time: "10:30 AM",
  },
  {
    id: "REM-6",
    assignedTo: "rep-ranjan",
    leadId: "LD-2036",
    leadName: "Priyanka Menon",
    phone: "+91 98950 31877",
    project: "Lakeside Enclave",
    source: "Website",
    type: "site-visit",
    title: "Site Visit: Lakeside Enclave (Send Maps pin)",
    dueLabel: "Upcoming",
    time: "Dec 7, 11:00 AM",
  },
  {
    id: "REM-7",
    assignedTo: "rep-arjun",
    leadId: "LD-2037",
    leadName: "Suresh Babu Reddy",
    phone: "+91 99001 44820",
    project: "Sunrise Valley",
    source: "99acres",
    type: "callback",
    title: "Follow-up call after 4:00 PM as requested",
    dueLabel: "Today",
    time: "4:30 PM",
    urgent: true,
  },
  {
    id: "REM-8",
    assignedTo: "rep-arjun",
    leadId: "LD-2030",
    leadName: "Arvind Krishnan",
    phone: "+91 98401 39022",
    project: "Oakridge Plots",
    source: "Website",
    type: "call",
    title: "Compare Phase 1 vs Phase 2 plot availability",
    dueLabel: "Upcoming",
    time: "Tomorrow, 11:00 AM",
  },
];
