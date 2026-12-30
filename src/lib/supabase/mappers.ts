import type {
  AdminUser,
  CallDisposition,
  CrmUser,
  FollowUpReminder,
  Lead,
  LeadActivity,
  LeadSource,
  LeadStage,
  MetaCapiEventLog,
  ProjectDetail,
  ProjectStatus,
  QualificationStatus,
  SalesRep,
  SiteVisitInfo,
  WebhookEvent,
} from "@/data/crm-data";

export interface DbProfileRow {
  id: string;
  full_name: string;
  email: string;
  role: "Admin" | "Sales Representative";
  company: string;
  initials: string;
  avatar_color: "neutral" | "blue" | "lime" | "pink";
  avatar_url?: string | null;
  assigned_projects: string[] | null;
  is_active: boolean;
  round_robin_enabled?: boolean | null;
}

export interface DbProjectRow {
  id: string;
  name: string;
  short_code?: string | null;
  routing_keywords?: string[] | null;
  location: string;
  rera_number: string;
  total_plots: number;
  available_plots: number;
  price_per_sqft: string;
  plot_sizes: string[] | null;
  status: ProjectStatus;
  amenities: string[] | null;
  nearby_locations: string[] | null;
  images: string[] | null;
  google_map_url: string | null;
  brochure_url: string | null;
  brochure_name: string | null;
  layout_plan_url: string | null;
  layout_plan_name: string | null;
  highlights: string;
}

export interface DbLeadRow {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  address?: string | null;
  source: LeadSource;
  stage: LeadStage;
  qualification: QualificationStatus;
  project: string;
  plot_size: Lead["plotSize"];
  assigned_to: string | null;
  assigned_by: string;
  assigned_at: string;
  last_call_outcome: CallDisposition;
  last_contact: string;
  next_follow_up: string;
  follow_up_urgency: Lead["followUpUrgency"];
  site_visit: SiteVisitInfo | null;
  notes: string;
  avatar_color: Lead["avatarColor"];
  created_at?: string;
  updated_at?: string;
  campaign_id?: string | null;
  campaign_name?: string | null;
  adset_id?: string | null;
  adset_name?: string | null;
  ad_id?: string | null;
  ad_name?: string | null;
  form_id?: string | null;
  form_name?: string | null;
  placement?: string | null;
  not_interested_reason?: string | null;
  meta_leadgen_id?: string | null;
  ctwa_clid?: string | null;
  fbc?: string | null;
  fbp?: string | null;
  event_source_url?: string | null;
  client_ip_address?: string | null;
  client_user_agent?: string | null;
  assigned_rep_name?: string | null;
  repeat_count?: number | null;
  last_repeat_at?: string | null;
  last_repeat_source?: string | null;
  previous_sources?: string[] | null;
}

export interface DbMetaCapiEventRow {
  id: string;
  lead_id: string | null;
  dataset_id: string;
  event_name: string;
  action_source: string;
  event_id: string;
  status: "sent" | "failed" | "skipped";
  http_status: number | null;
  events_received: number | null;
  fbtrace_id: string | null;
  error_message: string | null;
  created_at: string;
}

export interface DbWebhookEventRow {
  id: string;
  source: string;
  lead_name: string;
  phone: string;
  project: string;
  status: WebhookEvent["status"];
  lead_id: string | null;
  message: string;
  created_at: string;
}

export interface DbReminderRow {
  id: string;
  assigned_to: string | null;
  lead_id: string;
  lead_name: string;
  phone: string;
  project: string;
  source: LeadSource;
  type: FollowUpReminder["type"];
  title: string;
  due_label: FollowUpReminder["dueLabel"];
  time: string;
  urgent: boolean;
  completed: boolean;
}

export interface DbLeadActivityRow {
  id: string;
  lead_id: string;
  actor_id: string | null;
  actor_name: string;
  action_type: string;
  summary: string;
  created_at: string;
}

export function mapProfileToUser(row: DbProfileRow): CrmUser {
  if (row.role === "Admin") {
    const admin: AdminUser = {
      id: row.id,
      name: row.full_name,
      email: row.email,
      role: "Admin",
      company: row.company || "Aloka Developers",
      initials: row.initials,
      avatarColor: row.avatar_color ?? "neutral",
      avatarUrl: row.avatar_url ?? undefined,
    };
    return admin;
  }

  const rep: SalesRep = {
    id: row.id,
    name: row.full_name,
    email: row.email,
    role: "Sales Representative",
    company: row.company || "Aloka Developers",
    initials: row.initials,
    avatarColor: row.avatar_color ?? "blue",
    avatarUrl: row.avatar_url ?? undefined,
    assignedProjects: row.assigned_projects ?? [],
    isActive: row.is_active,
    roundRobinEnabled: row.round_robin_enabled !== false,
  };
  return rep;
}

export function mapDbProject(row: DbProjectRow): ProjectDetail {
  return {
    id: row.id,
    name: row.name,
    shortCode: row.short_code ?? undefined,
    routingKeywords: row.routing_keywords ?? [],
    location: row.location,
    reraNumber: row.rera_number,
    totalPlots: row.total_plots,
    availablePlots: row.available_plots,
    pricePerSqFt: row.price_per_sqft,
    plotSizes: row.plot_sizes ?? [],
    status: row.status,
    amenities: row.amenities ?? [],
    nearbyLocations: row.nearby_locations ?? [],
    images: row.images ?? [],
    googleMapUrl: row.google_map_url ?? undefined,
    brochureUrl: row.brochure_url ?? undefined,
    brochureName: row.brochure_name ?? undefined,
    layoutPlanUrl: row.layout_plan_url ?? undefined,
    layoutPlanName: row.layout_plan_name ?? undefined,
    highlights: row.highlights,
  };
}

export function mapProjectToDb(project: ProjectDetail): DbProjectRow {
  return {
    id: project.id,
    name: project.name,
    location: project.location,
    rera_number: project.reraNumber,
    total_plots: project.totalPlots,
    available_plots: project.availablePlots,
    price_per_sqft: project.pricePerSqFt,
    plot_sizes: project.plotSizes,
    status: project.status,
    amenities: project.amenities,
    nearby_locations: project.nearbyLocations,
    images: project.images,
    google_map_url: project.googleMapUrl ?? null,
    brochure_url: project.brochureUrl ?? null,
    brochure_name: project.brochureName ?? null,
    layout_plan_url: project.layoutPlanUrl ?? null,
    layout_plan_name: project.layoutPlanName ?? null,
    highlights: project.highlights,
    short_code: project.shortCode?.trim() || null,
    routing_keywords: project.routingKeywords ?? [],
  };
}

export function mapDbLead(row: DbLeadRow): Lead {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    city: row.city,
    address: row.address ?? "",
    source: row.source,
    stage: row.stage,
    qualification: row.qualification,
    project: row.project,
    plotSize: row.plot_size,
    assignedTo: row.assigned_to ?? "unassigned",
    assignedBy: row.assigned_by,
    assignedAt: row.assigned_at,
    lastCallOutcome: row.last_call_outcome,
    lastContact: row.last_contact,
    nextFollowUp: row.next_follow_up,
    followUpUrgency: row.follow_up_urgency,
    siteVisit: row.site_visit ?? { status: "None" },
    notes: row.notes,
    avatarColor: row.avatar_color ?? "blue",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    campaignId: row.campaign_id ?? undefined,
    campaignName: row.campaign_name ?? undefined,
    adsetId: row.adset_id ?? undefined,
    adsetName: row.adset_name ?? undefined,
    adId: row.ad_id ?? undefined,
    adName: row.ad_name ?? undefined,
    formId: row.form_id ?? undefined,
    formName: row.form_name ?? undefined,
    placement: row.placement ?? undefined,
    notInterestedReason: row.not_interested_reason ?? undefined,
    metaLeadgenId: row.meta_leadgen_id ?? undefined,
    ctwaClid: row.ctwa_clid ?? undefined,
    fbc: row.fbc ?? undefined,
    fbp: row.fbp ?? undefined,
    eventSourceUrl: row.event_source_url ?? undefined,
    clientIpAddress: row.client_ip_address ?? undefined,
    clientUserAgent: row.client_user_agent ?? undefined,
    assignedRepName: row.assigned_rep_name ?? undefined,
    repeatCount: row.repeat_count ?? 0,
    lastRepeatAt: row.last_repeat_at ?? undefined,
    lastRepeatSource: row.last_repeat_source ?? undefined,
    previousSources: row.previous_sources ?? [],
  };
}

export function mapLeadToDb(lead: Lead): DbLeadRow {
  return {
    id: lead.id,
    name: lead.name,
    phone: lead.phone,
    email: lead.email,
    city: lead.city,
    address: lead.address?.trim() ?? "",
    source: lead.source,
    stage: lead.stage,
    qualification: lead.qualification,
    project: lead.project,
    plot_size: lead.plotSize,
    assigned_to:
      !lead.assignedTo || lead.assignedTo === "unassigned"
        ? null
        : lead.assignedTo,
    assigned_by: lead.assignedBy,
    assigned_at: lead.assignedAt,
    last_call_outcome: lead.lastCallOutcome,
    last_contact: lead.lastContact,
    next_follow_up: lead.nextFollowUp,
    follow_up_urgency: lead.followUpUrgency,
    site_visit: lead.siteVisit,
    notes: lead.notes,
    avatar_color: lead.avatarColor,
    campaign_id: lead.campaignId ?? null,
    campaign_name: lead.campaignName ?? null,
    adset_id: lead.adsetId ?? null,
    adset_name: lead.adsetName ?? null,
    ad_id: lead.adId ?? null,
    ad_name: lead.adName ?? null,
    form_id: lead.formId ?? null,
    form_name: lead.formName ?? null,
    placement: lead.placement ?? null,
    not_interested_reason: lead.notInterestedReason ?? null,
    meta_leadgen_id: lead.metaLeadgenId ?? null,
    ctwa_clid: lead.ctwaClid ?? null,
    fbc: lead.fbc ?? null,
    fbp: lead.fbp ?? null,
    event_source_url: lead.eventSourceUrl ?? null,
    client_ip_address: lead.clientIpAddress ?? null,
    client_user_agent: lead.clientUserAgent ?? null,
    assigned_rep_name: lead.assignedRepName ?? null,
    repeat_count: lead.repeatCount ?? 0,
    last_repeat_at: lead.lastRepeatAt ?? null,
    last_repeat_source: lead.lastRepeatSource ?? null,
    previous_sources: lead.previousSources ?? [],
  };
}

export function mapDbMetaCapiEvent(row: DbMetaCapiEventRow): MetaCapiEventLog {
  return {
    id: row.id,
    leadId: row.lead_id ?? undefined,
    datasetId: row.dataset_id,
    eventName: row.event_name,
    actionSource: row.action_source,
    eventId: row.event_id,
    status: row.status,
    httpStatus: row.http_status ?? undefined,
    eventsReceived: row.events_received ?? undefined,
    fbtraceId: row.fbtrace_id ?? undefined,
    errorMessage: row.error_message ?? undefined,
    createdAt: row.created_at,
  };
}

export function mapDbReminder(row: DbReminderRow): FollowUpReminder {
  return {
    id: row.id,
    assignedTo: row.assigned_to ?? "unassigned",
    leadId: row.lead_id,
    leadName: row.lead_name,
    phone: row.phone,
    project: row.project,
    source: row.source,
    type: row.type,
    title: row.title,
    dueLabel: row.due_label,
    time: row.time,
    urgent: row.urgent,
    completed: row.completed,
  };
}

export function mapDbActivity(row: DbLeadActivityRow): LeadActivity {
  return {
    id: row.id,
    leadId: row.lead_id,
    actorId: row.actor_id ?? undefined,
    actorName: row.actor_name,
    actionType: row.action_type,
    summary: row.summary,
    createdAt: row.created_at,
  };
}

export function mapDbWebhookEvent(row: DbWebhookEventRow): WebhookEvent {
  return {
    id: row.id,
    source: row.source,
    leadName: row.lead_name,
    phone: row.phone,
    project: row.project,
    status: row.status,
    leadId: row.lead_id ?? undefined,
    message: row.message,
    createdAt: row.created_at,
  };
}
