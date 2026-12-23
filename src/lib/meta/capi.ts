import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DEFAULT_META_CAPI_CONFIG,
  type Lead,
  type MetaCapiConfig,
  type MetaCapiStageToggles,
} from "@/data/crm-data";
import { readMetaConfig, readSetting } from "@/lib/crm/ingest-lead";

const GRAPH_VERSION = "v21.0";

const PLOT_SQFT_MAP: Record<string, number> = {
  "30×40 (1200 sq.ft)": 1200,
  "30×45 (1350 sq.ft)": 1350,
  "30×50 (1500 sq.ft)": 1500,
  "40×60 (2400 sq.ft)": 2400,
  "50×80 (4000 sq.ft)": 4000,
  "Corner Plot": 1500,
};

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function hashNormalizedText(raw?: string | null): string | undefined {
  const cleaned = (raw ?? "").trim().toLowerCase();
  return cleaned ? sha256(cleaned) : undefined;
}

export function hashMetaPhone(rawPhone?: string | null): string | undefined {
  let digits = (rawPhone ?? "").replace(/\D/g, "");
  if (!digits) return undefined;
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = `91${digits.slice(1)}`;
  } else if (digits.length === 10) {
    digits = `91${digits}`;
  }
  return digits.length >= 10 ? sha256(digits) : undefined;
}

export function hashMetaEmail(rawEmail?: string | null): string | undefined {
  const cleaned = (rawEmail ?? "").trim().toLowerCase();
  if (!cleaned || cleaned === "not-provided@prospect.in") return undefined;
  return sha256(cleaned);
}

function splitName(fullName?: string | null): { fn?: string; ln?: string } {
  const parts = (fullName ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return {};
  if (parts.length === 1) return { fn: sha256(parts[0]) };
  return {
    fn: sha256(parts[0]),
    ln: sha256(parts.slice(1).join(" ")),
  };
}

function normalizeCityHash(rawCity?: string | null): string | undefined {
  const cleaned = (rawCity ?? "").trim().toLowerCase().replace(/[^a-z]/g, "");
  return cleaned ? sha256(cleaned) : undefined;
}

export function extractSqftFromPlotSize(plotSize?: string | null): number {
  if (!plotSize) return 1200;
  if (PLOT_SQFT_MAP[plotSize]) return PLOT_SQFT_MAP[plotSize];
  const parenMatch = plotSize.match(/\((\d{3,5})\s*sq\.?\s*ft\)/i);
  if (parenMatch) return Number(parenMatch[1]) || 1200;
  const dimMatch = plotSize.match(/(\d{2,3})\s*[x×*]\s*(\d{2,3})/i);
  if (dimMatch) {
    const area = Number(dimMatch[1]) * Number(dimMatch[2]);
    if (area > 0) return area;
  }
  return 1200;
}

export function calculateDealValueInr(
  project: string,
  plotSize: string | undefined,
  config: MetaCapiConfig,
): number {
  const projectKey = Object.keys(config.projectValues).find(
    (k) => k.toLowerCase() === project.trim().toLowerCase(),
  );
  const baseValue =
    (projectKey ? config.projectValues[projectKey] : undefined) ??
    (project.toLowerCase().includes("bhumika") ? 4198000 : 3660000);

  const sqft = extractSqftFromPlotSize(plotSize);
  // Base values reflect the minimum standard 1200 sq.ft configuration; scale larger plot choices proportionally.
  return Math.round(baseValue * (sqft / 1200));
}

export interface ResolvedCapiConfig {
  config: MetaCapiConfig;
  accessToken: string;
  metaPageId: string;
  usingFallbackPageToken: boolean;
}

const DEFAULT_META_PAGE_ID = "1260417577151167";

const BUSINESS_MESSAGING_ALLOWED_EVENTS = new Set([
  "LeadSubmitted",
  "QualifiedLead",
  "Purchase",
]);

export async function readMetaCapiConfig(
  supabase: SupabaseClient | null,
): Promise<ResolvedCapiConfig> {
  let stored: Partial<MetaCapiConfig> | null = null;
  if (supabase) {
    stored = await readSetting<Partial<MetaCapiConfig>>(supabase, "meta_capi");
  }

  const stageToggles: MetaCapiStageToggles = {
    ...DEFAULT_META_CAPI_CONFIG.stageToggles,
    ...(stored?.stageToggles ?? {}),
  };

  const config: MetaCapiConfig = {
    enabled: stored?.enabled ?? DEFAULT_META_CAPI_CONFIG.enabled,
    pixelId:
      stored?.pixelId?.trim() ||
      process.env.META_PIXEL_ID?.trim() ||
      DEFAULT_META_CAPI_CONFIG.pixelId,
    capiAccessToken: stored?.capiAccessToken?.trim() || "",
    testEventCode: stored?.testEventCode?.trim() || "",
    projectValues: {
      ...DEFAULT_META_CAPI_CONFIG.projectValues,
      ...(stored?.projectValues ?? {}),
    },
    stageToggles,
  };

  const metaIntegration = await readMetaConfig(supabase);
  const customToken =
    config.capiAccessToken || process.env.META_CAPI_ACCESS_TOKEN?.trim() || "";
  const fallbackToken = metaIntegration.pageAccessToken?.trim() || "";

  return {
    config,
    accessToken: customToken || fallbackToken,
    metaPageId:
      metaIntegration.pageId?.trim() ||
      process.env.META_PAGE_ID?.trim() ||
      DEFAULT_META_PAGE_ID,
    usingFallbackPageToken: !customToken && Boolean(fallbackToken),
  };
}

export function resolveEventsForLeadUpdate(
  updated: Lead,
  previous: Lead | null | undefined,
  config: MetaCapiConfig,
): string[] {
  if (!config.enabled) return [];
  const events: string[] = [];
  const toggles = config.stageToggles;

  const movedToQualified =
    (updated.stage === "Qualified" && previous?.stage !== "Qualified") ||
    (updated.qualification === "Hot" &&
      previous?.qualification !== "Hot" &&
      updated.stage !== "Not Interested" &&
      updated.stage !== "Booked");
  if (movedToQualified && toggles.sendQualifiedOnHotOrQualified) {
    events.push("QualifiedLead");
  }

  const movedToScheduled =
    (updated.stage === "Visit Scheduled" &&
      previous?.stage !== "Visit Scheduled") ||
    (updated.siteVisit?.status === "Scheduled" &&
      previous?.siteVisit?.status !== "Scheduled");
  if (movedToScheduled && toggles.sendScheduleOnVisitScheduled) {
    events.push("Schedule");
  }

  const movedToVisitDone =
    (updated.stage === "Visit Done" && previous?.stage !== "Visit Done") ||
    (updated.siteVisit?.status === "Completed" &&
      previous?.siteVisit?.status !== "Completed");
  if (movedToVisitDone && toggles.sendVisitDone) {
    events.push("SiteVisitDone");
  }

  const movedToBooked =
    updated.stage === "Booked" && previous?.stage !== "Booked";
  if (movedToBooked && toggles.sendPurchaseOnBooked) {
    events.push("Purchase");
  }

  const isNowDisqualified =
    updated.stage === "Not Interested" || updated.qualification === "Junk";
  const wasDisqualified =
    previous?.stage === "Not Interested" || previous?.qualification === "Junk";
  const movedToDisqualified = isNowDisqualified && !wasDisqualified;
  if (movedToDisqualified && toggles.sendDisqualifiedOnNotInterested) {
    events.push("DisqualifiedLead");
  }

  return Array.from(new Set(events));
}

export type CapiTrack = "system_generated" | "business_messaging" | "website";

/**
 * Only Meta-attributed leads (Instant Form `lead_id`, CTWA `ctwa_clid`, Meta Click `_fbc`/`_fbp`)
 * or genuine Website leads (`source === "Website"`) should ever be sent to Meta CAPI.
 * Third-party portals (Housing.com, Magicbricks, 99acres) & organic non-CTWA WhatsApp chats are skipped.
 */
export function isLeadEligibleForMetaCapi(lead: Lead): boolean {
  return Boolean(
    lead.metaLeadgenId?.trim() ||
      lead.ctwaClid?.trim() ||
      lead.fbc?.trim() ||
      lead.fbp?.trim() ||
      lead.source === "Website",
  );
}

export function determineCapiTrack(
  lead: Lead,
  requestedEventName = "Lead",
): { actionSource: CapiTrack; resolvedEventName: string } {
  if (lead.metaLeadgenId?.trim()) {
    return { actionSource: "system_generated", resolvedEventName: requestedEventName };
  }
  if (lead.ctwaClid?.trim()) {
    const normalizedName =
      requestedEventName === "Lead" ? "LeadSubmitted" : requestedEventName;
    if (BUSINESS_MESSAGING_ALLOWED_EVENTS.has(normalizedName)) {
      return {
        actionSource: "business_messaging",
        resolvedEventName: normalizedName,
      };
    }
    // Schedule, SiteVisitDone, DisqualifiedLead are rejected by Meta on business_messaging (2804066);
    // send them as CRM system_generated conversion quality events instead.
    return { actionSource: "system_generated", resolvedEventName: normalizedName };
  }
  if (lead.fbc?.trim() || lead.fbp?.trim() || lead.source === "Website") {
    return { actionSource: "website", resolvedEventName: requestedEventName };
  }
  return { actionSource: "system_generated", resolvedEventName: requestedEventName };
}

function defaultEventSourceUrl(lead: Lead): string {
  if (lead.eventSourceUrl?.trim()) return lead.eventSourceUrl.trim();
  if (lead.project.toLowerCase().includes("green")) {
    return "https://greencounty.alokadevelopers.com/";
  }
  return "https://alokadevelopers.com/";
}

export interface DispatchCapiResult {
  leadId?: string;
  eventName: string;
  actionSource: CapiTrack;
  datasetId: string;
  eventId: string;
  status: "sent" | "failed" | "skipped";
  httpStatus?: number;
  eventsReceived?: number;
  fbtraceId?: string;
  errorMessage?: string;
}

export async function dispatchMetaCapiEvent(
  supabase: SupabaseClient,
  lead: Lead,
  requestedEventName: string,
  options?: {
    eventIdOverride?: string;
    testEventCodeOverride?: string;
    ignoreStageToggles?: boolean;
    skipDedupe?: boolean;
    eventTimeSeconds?: number;
  },
): Promise<DispatchCapiResult> {
  const { config, accessToken, metaPageId } = await readMetaCapiConfig(supabase);
  const datasetId = config.pixelId || DEFAULT_META_CAPI_CONFIG.pixelId;
  const { actionSource, resolvedEventName: eventName } = determineCapiTrack(
    lead,
    requestedEventName,
  );
  const eventId =
    options?.eventIdOverride?.trim() ||
    `${lead.id}_${eventName}_${actionSource}`;

  if (!config.enabled && !options?.ignoreStageToggles) {
    return {
      leadId: lead.id,
      eventName,
      actionSource,
      datasetId,
      eventId,
      status: "skipped",
      errorMessage: "Meta CAPI sync is currently paused in Settings.",
    };
  }

  if (!options?.skipDedupe && !isLeadEligibleForMetaCapi(lead)) {
    return {
      leadId: lead.id,
      eventName,
      actionSource,
      datasetId,
      eventId,
      status: "skipped",
      errorMessage:
        "Skipped non-Meta third-party lead (no lead_id, ctwa_clid, fbc/fbp, or Website source).",
    };
  }

  if (!accessToken) {
    const msg = "No Meta CAPI Access Token or Page Access Token configured.";
    await supabase.from("meta_capi_events").insert({
      lead_id: lead.id || null,
      dataset_id: datasetId,
      event_name: eventName,
      action_source: actionSource,
      event_id: eventId,
      status: "failed",
      error_message: msg,
    });
    return {
      leadId: lead.id,
      eventName,
      actionSource,
      datasetId,
      eventId,
      status: "failed",
      errorMessage: msg,
    };
  }

  if (!options?.skipDedupe && lead.id) {
    const { data: existingSent } = await supabase
      .from("meta_capi_events")
      .select("id")
      .eq("lead_id", lead.id)
      .eq("dataset_id", datasetId)
      .eq("event_name", eventName)
      .eq("action_source", actionSource)
      .eq("status", "sent")
      .limit(1);

    if (existingSent && existingSent.length > 0) {
      return {
        leadId: lead.id,
        eventName,
        actionSource,
        datasetId,
        eventId,
        status: "skipped",
        errorMessage: "Event already sent for this lead and stage.",
      };
    }
  }

  const { fn, ln } = splitName(lead.name);
  const ph = hashMetaPhone(lead.phone);
  const em = hashMetaEmail(lead.email);
  const ct = normalizeCityHash(lead.city || "Bengaluru");
  const country = hashNormalizedText("in");

  const userData: Record<string, unknown> = {
    external_id: sha256(lead.id || lead.phone || String(Date.now())),
  };
  if (ph) userData.ph = [ph];
  if (em) userData.em = [em];
  if (fn) userData.fn = [fn];
  if (ln) userData.ln = [ln];
  if (ct) userData.ct = [ct];
  if (country) userData.country = [country];

  if (actionSource === "system_generated") {
    if (lead.metaLeadgenId?.trim()) {
      userData.lead_id = lead.metaLeadgenId.trim();
    }
    // Include raw click/browser cookies when available on CRM quality events
    if (lead.fbc?.trim()) userData.fbc = lead.fbc.trim();
    if (lead.fbp?.trim()) userData.fbp = lead.fbp.trim();
  } else if (actionSource === "business_messaging" && lead.ctwaClid) {
    userData.ctwa_clid = lead.ctwaClid.trim();
    // Required by Meta CAPI for business_messaging WhatsApp events (error subcode 2804116)
    userData.page_id = metaPageId;
  } else {
    if (lead.fbc?.trim()) userData.fbc = lead.fbc.trim();
    if (lead.fbp?.trim()) userData.fbp = lead.fbp.trim();
    if (lead.clientIpAddress?.trim()) {
      userData.client_ip_address = lead.clientIpAddress.trim();
    }
    if (lead.clientUserAgent?.trim()) {
      userData.client_user_agent = lead.clientUserAgent.trim();
    }
  }

  const customData: Record<string, unknown> = {
    project: lead.project,
    plot_size: lead.plotSize,
    lead_source: lead.source,
    crm_stage: lead.stage,
    qualification: lead.qualification,
  };

  if (actionSource === "system_generated") {
    customData.event_source = "crm";
    customData.lead_event_source = "Aloka CRM";
  }

  if (eventName === "Purchase") {
    customData.currency = "INR";
    customData.value = calculateDealValueInr(
      lead.project,
      lead.plotSize,
      config,
    );
  }

  if (eventName === "DisqualifiedLead") {
    customData.disqualification_reason =
      lead.notInterestedReason?.trim() ||
      (lead.lastCallOutcome !== "Not Called Yet"
        ? lead.lastCallOutcome
        : lead.qualification === "Junk"
          ? "Junk"
          : "Not Interested");
  }

  const eventPayload: Record<string, unknown> = {
    event_name: eventName,
    event_time: options?.eventTimeSeconds ?? Math.floor(Date.now() / 1000),
    event_id: eventId,
    action_source: actionSource,
    user_data: userData,
    custom_data: customData,
  };

  if (actionSource === "website") {
    eventPayload.event_source_url = defaultEventSourceUrl(lead);
  } else if (actionSource === "business_messaging") {
    eventPayload.messaging_channel = "whatsapp";
  }

  const body: Record<string, unknown> = {
    data: [eventPayload],
  };

  const testCode = (
    options?.testEventCodeOverride ?? config.testEventCode ?? ""
  ).trim();
  if (testCode) {
    body.test_event_code = testCode;
  }

  const endpoint = `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(datasetId)}/events?access_token=${encodeURIComponent(accessToken)}`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    const json = (await res.json().catch(() => ({}))) as {
      events_received?: number;
      fbtrace_id?: string;
      error?: { message?: string; error_user_msg?: string };
    };

    const ok = res.ok && !json.error;
    const errorMessage = ok
      ? undefined
      : json.error?.error_user_msg ||
        json.error?.message ||
        `Meta Graph API HTTP ${res.status}`;

    const logRow = {
      lead_id: options?.skipDedupe ? null : lead.id || null,
      dataset_id: datasetId,
      event_name: eventName,
      action_source: actionSource,
      event_id: eventId,
      status: ok ? ("sent" as const) : ("failed" as const),
      http_status: res.status,
      events_received: json.events_received ?? null,
      fbtrace_id: json.fbtrace_id ?? null,
      error_message: errorMessage ?? null,
    };

    await supabase.from("meta_capi_events").insert(logRow);

    return {
      leadId: lead.id,
      eventName,
      actionSource,
      datasetId,
      eventId,
      status: logRow.status,
      httpStatus: res.status,
      eventsReceived: json.events_received,
      fbtraceId: json.fbtrace_id,
      errorMessage,
    };
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : "Network error calling Meta CAPI";
    await supabase.from("meta_capi_events").insert({
      lead_id: options?.skipDedupe ? null : lead.id || null,
      dataset_id: datasetId,
      event_name: eventName,
      action_source: actionSource,
      event_id: eventId,
      status: "failed",
      error_message: errorMessage,
    });
    return {
      leadId: lead.id,
      eventName,
      actionSource,
      datasetId,
      eventId,
      status: "failed",
      errorMessage,
    };
  }
}
