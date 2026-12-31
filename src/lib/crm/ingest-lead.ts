import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  GENERAL_ENQUIRY_PROJECT,
  generateLeadId,
  normalizePhoneDigits,
  type LeadSource,
  type PlotSizePref,
} from "@/data/crm-data";
import {
  readProjectRoutingCatalogAndConfig,
  resolveProjectWithCatalog,
} from "@/lib/crm/project-router";

export interface IncomingLeadPayload {
  name?: string;
  fullName?: string;
  full_name?: string;
  lead_name?: string;
  customer_name?: string;
  customer?: string;
  buyerName?: string;
  buyer_name?: string;
  cname?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  phone_number?: string;
  mobile?: string;
  contact_no?: string;
  buyerMobile?: string;
  buyerPhone?: string;
  buyer_mobile?: string;
  cno?: string;
  tel?: string;
  email?: string;
  email_id?: string;
  buyerEmail?: string;
  buyer_email?: string;
  city?: string;
  location?: string;
  locality?: string;
  source?: string;
  project?: string;
  project_name?: string;
  project_preference?: string;
  projName?: string;
  property_name?: string;
  property?: string;
  campaign_name?: string;
  campaign?: string;
  enquiry_type?: string;
  visit_date?: string;
  visitDate?: string;
  pickup?: string;
  pickupLocation?: string;
  plotSize?: string;
  plot_size?: string;
  configuration?: string;
  notes?: string;
  message?: string;
  comments?: string;
  remarks?: string;
  query?: string;
  autoAssign?: boolean | string;
  google_key?: string;
  secret?: string;
  token?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  gclid?: string;
  fbclid?: string;
  campaign_id?: string;
  adset_id?: string;
  adset_name?: string;
  ad_id?: string;
  ad_name?: string;
  ad_headline?: string;
  ad_body?: string;
  form_id?: string;
  form_name?: string;
  placement?: string;
  meta_leadgen_id?: string;
  ctwa_clid?: string;
  fbc?: string;
  fbp?: string;
  event_source_url?: string;
  referrer?: string;
  event_id?: string;
  client_ip_address?: string;
  ip_address?: string;
  client_user_agent?: string;
  user_agent?: string;
}

export interface MetaIntegrationConfig {
  appId?: string;
  appSecret?: string;
  verifyToken?: string;
  pageId?: string;
  pageName?: string;
  pageAccessToken?: string;
}

const ALLOWED_CORS_ORIGINS = new Set([
  "https://alokadevelopers.com",
  "https://www.alokadevelopers.com",
  "https://greencounty.alokadevelopers.com",
  "https://crm.alokadevelopers.com",
  "http://localhost:3000",
]);

const KNOWN_SOURCES: { match: string[]; canonical: LeadSource }[] = [
  { match: ["meta", "facebook", "fb", "instagram", "ig"], canonical: "Meta Ads" },
  { match: ["google"], canonical: "Google Ads" },
  { match: ["housing"], canonical: "Housing.com" },
  { match: ["magicbricks", "magic bricks", "mb"], canonical: "Magicbricks" },
  { match: ["99acres", "99 acres", "ninety nine"], canonical: "99acres" },
  { match: ["whatsapp", "wa", "wati", "interakt", "aisensy"], canonical: "WhatsApp" },
  { match: ["social", "youtube", "linkedin", "twitter"], canonical: "Social Media" },
  { match: ["referral", "refer", "partner", "broker"], canonical: "Referral" },
  {
    match: ["website", "web", "landing", "greencounty", "alokadevelopers"],
    canonical: "Website",
  },
];

export function getCorsHeaders(request: Request): HeadersInit {
  const origin = request.headers.get("origin") ?? "";
  const allowedOrigin = ALLOWED_CORS_ORIGINS.has(origin)
    ? origin
    : "https://crm.alokadevelopers.com";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, x-webhook-secret",
  };
}

export function createServiceSupabase(): SupabaseClient | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return null;
  return createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function normalizeSource(rawSource?: string): LeadSource {
  const value = (rawSource ?? "").trim().toLowerCase();
  if (!value) return "Website";
  for (const entry of KNOWN_SOURCES) {
    if (entry.match.some((kw) => value.includes(kw))) {
      return entry.canonical;
    }
  }
  return "Website";
}

export function normalizeProject(rawProject?: string, rawCampaign?: string): string {
  return resolveProjectWithCatalog(
    {
      explicitProject: rawProject,
      campaignName: rawCampaign,
    },
    [],
  ).project;
}

export function unwrapVendorPayload(
  raw: Record<string, unknown>,
): IncomingLeadPayload {
  // 1. Google Ads Lead Form webhook (user_column_data)
  if (Array.isArray(raw.user_column_data)) {
    const colMap = new Map<string, string>();
    const customAnswers: string[] = [];
    let projectPref = "";
    let plotSizeRaw = "";

    for (const item of raw.user_column_data as Array<{
      column_id?: string;
      column_name?: string;
      string_value?: string;
    }>) {
      const key = (item.column_id || item.column_name || "").trim();
      const val = (item.string_value ?? "").trim();
      if (!key || !val) continue;
      const upper = key.toUpperCase();
      colMap.set(upper, val);

      if (
        !["FULL_NAME", "FIRST_NAME", "LAST_NAME", "PHONE_NUMBER", "USER_PHONE", "EMAIL", "USER_EMAIL", "CITY", "REGION"].includes(
          upper,
        )
      ) {
        if (/plot|size|dimension|sq\.?\s*ft|configuration|area/i.test(key) && !plotSizeRaw) {
          plotSizeRaw = val;
        } else if (/project|property|venture|enclave|county|layout|interested|looking_for|prefer|site/i.test(key) && !projectPref) {
          projectPref = val;
        }
        customAnswers.push(`${item.column_name || key}: ${val}`);
      }
    }
    return {
      name:
        colMap.get("FULL_NAME") ||
        [colMap.get("FIRST_NAME"), colMap.get("LAST_NAME")]
          .filter(Boolean)
          .join(" "),
      phone: colMap.get("PHONE_NUMBER") || colMap.get("USER_PHONE") || "",
      email: colMap.get("EMAIL") || colMap.get("USER_EMAIL") || "",
      city: colMap.get("CITY") || colMap.get("REGION") || "",
      source: "Google Ads",
      project_preference: projectPref || undefined,
      plotSize: plotSizeRaw || undefined,
      campaign_id:
        typeof raw.campaign_id === "string" || typeof raw.campaign_id === "number"
          ? String(raw.campaign_id)
          : undefined,
      campaign_name:
        typeof raw.campaign_name === "string" ? raw.campaign_name : undefined,
      google_key: typeof raw.google_key === "string" ? raw.google_key : undefined,
      notes: [
        `Google Ads Lead Form (form_id: ${String(raw.form_id ?? "unknown")})`,
        ...customAnswers,
      ]
        .filter(Boolean)
        .join("\n"),
    };
  }

  // 2. Meta Lead Ads raw field_data ([{ name, values: [...] }])
  if (Array.isArray(raw.field_data)) {
    const metaMap = new Map<string, string>();
    const customAnswers: string[] = [];
    let projectPref = "";
    let plotSizeRaw = "";
    const standardKeys = new Set([
      "full_name",
      "name",
      "first_name",
      "last_name",
      "phone_number",
      "phone",
      "mobile",
      "email",
      "city",
      "location",
    ]);

    for (const field of raw.field_data as Array<{
      name?: string;
      values?: unknown[];
    }>) {
      if (
        field.name &&
        Array.isArray(field.values) &&
        field.values[0] !== undefined
      ) {
        const key = field.name.toLowerCase().trim();
        const val = String(field.values[0]).trim();
        if (!val) continue;
        metaMap.set(key, val);

        if (!standardKeys.has(key)) {
          if (/plot|size|dimension|sq\.?\s*ft|configuration|area/i.test(key) && !plotSizeRaw) {
            plotSizeRaw = val;
          } else if (
            /project|property|venture|enclave|county|layout|interested|looking_for|prefer|site/i.test(
              key,
            ) &&
            !projectPref
          ) {
            projectPref = val;
          }
          customAnswers.push(`${field.name.replace(/_/g, " ")}: ${val}`);
        }
      }
    }
    return {
      name:
        metaMap.get("full_name") ||
        metaMap.get("name") ||
        [metaMap.get("first_name"), metaMap.get("last_name")]
          .filter(Boolean)
          .join(" "),
      phone:
        metaMap.get("phone_number") ||
        metaMap.get("phone") ||
        metaMap.get("mobile") ||
        "",
      email: metaMap.get("email") || "",
      city: metaMap.get("city") || metaMap.get("location") || "",
      source: "Meta Ads",
      project_preference: projectPref || undefined,
      plotSize: plotSizeRaw || undefined,
      campaign_name:
        typeof raw.campaign_name === "string" ? raw.campaign_name : undefined,
      notes: [
        typeof raw.form_name === "string"
          ? `Meta Lead Form: ${raw.form_name}`
          : "",
        ...customAnswers,
      ]
        .filter(Boolean)
        .join("\n") || undefined,
    };
  }

  return raw as IncomingLeadPayload;
}

export async function parseIncomingBody(
  request: Request,
): Promise<Record<string, unknown>> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/x-www-form-urlencoded")) {
    const text = await request.text();
    const params = new URLSearchParams(text);
    const out: Record<string, unknown> = {};
    for (const [k, v] of params.entries()) {
      out[k] = v;
    }
    return out;
  }

  const rawText = await request.text();
  if (!rawText.trim()) {
    return {};
  }
  const json = JSON.parse(rawText) as Record<string, unknown>;
  return json && typeof json === "object" ? json : {};
}

export async function enrichMetaAdById(
  adId: string,
  accessToken: string,
): Promise<{
  adId: string;
  adName?: string;
  adsetId?: string;
  adsetName?: string;
  campaignId?: string;
  campaignName?: string;
} | null> {
  const cleanAdId = adId.trim();
  const cleanToken = accessToken.trim();
  if (!cleanAdId || !cleanToken) return null;

  try {
    const graphUrl = `https://graph.facebook.com/v21.0/${encodeURIComponent(cleanAdId)}?fields=id,name,adset_id,adset{id,name},campaign_id,campaign{id,name}&access_token=${encodeURIComponent(cleanToken)}`;
    const res = await fetch(graphUrl, { cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      id?: string;
      name?: string;
      adset_id?: string;
      adset?: { id?: string; name?: string };
      campaign_id?: string;
      campaign?: { id?: string; name?: string };
    };
    return {
      adId: json.id || cleanAdId,
      adName: json.name,
      adsetId: json.adset_id || json.adset?.id,
      adsetName: json.adset?.name,
      campaignId: json.campaign_id || json.campaign?.id,
      campaignName: json.campaign?.name,
    };
  } catch {
    return null;
  }
}

export async function readSetting<T>(
  supabase: SupabaseClient,
  key: string,
): Promise<T | null> {
  try {
    const { data } = await supabase
      .from("crm_settings")
      .select("value")
      .eq("key", key)
      .maybeSingle();
    return (data?.value as T | null | undefined) ?? null;
  } catch {
    return null;
  }
}

export async function readWebhookAutoAssignSetting(
  supabase: SupabaseClient,
): Promise<boolean> {
  const value = await readSetting<{ autoAssign?: boolean }>(
    supabase,
    "webhook_routing",
  );
  return value?.autoAssign === true;
}

export async function readMetaConfig(
  supabase: SupabaseClient | null,
): Promise<MetaIntegrationConfig> {
  const dbCfg = supabase
    ? await readSetting<MetaIntegrationConfig>(supabase, "meta_integration")
    : null;
  return {
    appId: process.env.META_APP_ID || dbCfg?.appId || "",
    appSecret: process.env.META_APP_SECRET || dbCfg?.appSecret || "",
    verifyToken: process.env.META_VERIFY_TOKEN || dbCfg?.verifyToken || "",
    pageId: process.env.META_PAGE_ID || dbCfg?.pageId || "",
    pageName: dbCfg?.pageName || "",
    pageAccessToken:
      process.env.META_PAGE_ACCESS_TOKEN || dbCfg?.pageAccessToken || "",
  };
}

/**
 * Atomic sequential round-robin rep assignment backed by Postgres RPC
 * `next_round_robin_rep` (locks `crm_settings.round_robin_cursor` FOR UPDATE
 * so simultaneous webhooks never assign consecutive leads to the same rep).
 */
async function selectRoundRobinRep(
  supabase: SupabaseClient,
  project: string,
): Promise<string | null> {
  const { data: rpcRepId, error: rpcError } = await supabase.rpc(
    "next_round_robin_rep",
    { p_project: project },
  );

  if (!rpcError) {
    return typeof rpcRepId === "string" && rpcRepId.trim()
      ? rpcRepId
      : null;
  }

  console.warn("next_round_robin_rep RPC unavailable, using fallback:", rpcError.message);

  // Fallback: deterministic alphabetical rotation persisted in crm_settings
  const { data: reps } = await supabase
    .from("profiles")
    .select("id, full_name, assigned_projects")
    .eq("role", "Sales Representative")
    .eq("is_active", true)
    .eq("round_robin_enabled", true)
    .order("full_name", { ascending: true })
    .order("id", { ascending: true });

  if (!reps || reps.length === 0) return null;

  const eligible = reps.filter((r) =>
    Array.isArray(r.assigned_projects)
      ? r.assigned_projects.includes(project)
      : false,
  );
  const pool = eligible.length > 0 ? eligible : reps;
  const poolKey = eligible.length > 0 && project.trim() ? project.trim() : "__global__";
  const poolIds = pool.map((r) => r.id as string);

  const cursor = await readSetting<{
    lastAssignedRepId?: string | null;
    byProject?: Record<string, string>;
  }>(supabase, "round_robin_cursor");

  const byProject = cursor?.byProject ?? {};
  const lastId = byProject[poolKey] ?? cursor?.lastAssignedRepId ?? null;
  const lastIdx = lastId ? poolIds.indexOf(lastId) : -1;
  const nextId = poolIds[(lastIdx + 1) % poolIds.length];

  await supabase.from("crm_settings").upsert(
    {
      key: "round_robin_cursor",
      value: {
        lastAssignedRepId: nextId,
        byProject: { ...byProject, [poolKey]: nextId },
      },
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );

  return nextId;
}

export async function verifyWebhookAuth(
  request: Request,
  supabase: SupabaseClient,
  body: IncomingLeadPayload,
  url: URL,
): Promise<boolean> {
  const configuredSecret = process.env.CRM_WEBHOOK_SECRET;
  if (!configuredSecret) return true;

  const headerSecret = request.headers.get("x-webhook-secret");
  const querySecret =
    url.searchParams.get("secret") || url.searchParams.get("token");
  const payloadSecret = body.google_key || body.secret || body.token;

  if (
    headerSecret === configuredSecret ||
    querySecret === configuredSecret ||
    payloadSecret === configuredSecret
  ) {
    return true;
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const bearer = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (bearer) {
    const { data: authData } = await supabase.auth.getUser(bearer);
    if (authData.user?.id) {
      const { data: prof } = await supabase
        .from("profiles")
        .select("role, is_active")
        .eq("id", authData.user.id)
        .maybeSingle();
      if (prof?.role === "Admin" && prof?.is_active) {
        return true;
      }
    }
  }

  return false;
}

function buildUtmSummary(
  body: IncomingLeadPayload,
  url: URL,
): string {
  const parts = [
    ["utm_source", body.utm_source || url.searchParams.get("utm_source")],
    ["utm_medium", body.utm_medium || url.searchParams.get("utm_medium")],
    ["utm_campaign", body.utm_campaign || url.searchParams.get("utm_campaign")],
    ["utm_content", body.utm_content || url.searchParams.get("utm_content")],
    ["utm_term", body.utm_term || url.searchParams.get("utm_term")],
    ["gclid", body.gclid || url.searchParams.get("gclid")],
    ["fbclid", body.fbclid || url.searchParams.get("fbclid")],
  ]
    .filter(([, val]) => Boolean(val && String(val).trim()))
    .map(([k, val]) => `${k}=${String(val).trim()}`);

  return parts.length > 0 ? `Campaign Attribution: ${parts.join(", ")}` : "";
}

const inFlightPhoneLocks = new Map<string, Promise<unknown>>();

async function withPhoneLock<T>(
  phoneKey: string,
  fn: () => Promise<T>,
): Promise<T> {
  if (phoneKey.length < 10) return fn();
  const prev = inFlightPhoneLocks.get(phoneKey) ?? Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = prev.catch(() => undefined).then(() => gate);
  inFlightPhoneLocks.set(phoneKey, chained);

  await prev.catch(() => undefined);
  try {
    return await fn();
  } finally {
    release();
    if (inFlightPhoneLocks.get(phoneKey) === chained) {
      inFlightPhoneLocks.delete(phoneKey);
    }
  }
}

interface ExistingLeadMergeContext {
  normalizedPhone: string;
  name: string;
  phone: string;
  source: LeadSource;
  project: string;
  combinedNotes: string;
  payload: IncomingLeadPayload;
}

async function tryMergeExistingLead(
  supabase: SupabaseClient,
  ctx: ExistingLeadMergeContext,
): Promise<{ statusCode: number; body: Record<string, unknown> } | null> {
  if (ctx.normalizedPhone.length < 10) return null;

  const { data: existing } = await supabase
    .from("leads")
    .select(
      "id, source, project, plot_size, assigned_to, assigned_rep_name, repeat_count, previous_sources, campaign_id, campaign_name, adset_id, adset_name, ad_id, ad_name, form_id, form_name, placement, meta_leadgen_id, ctwa_clid, fbc, fbp, event_source_url, client_ip_address, client_user_agent",
    )
    .eq("phone_normalized", ctx.normalizedPhone)
    .limit(1)
    .maybeSingle();

  if (!existing) return null;

  const { payload, source, project, name, phone, combinedNotes } = ctx;
  const backfill: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (!existing.campaign_id && payload.campaign_id) {
    backfill.campaign_id = payload.campaign_id;
  }
  if (!existing.campaign_name && (payload.campaign_name || payload.campaign)) {
    backfill.campaign_name = (
      payload.campaign_name ||
      payload.campaign ||
      ""
    ).trim();
  }
  if (!existing.adset_id && payload.adset_id) {
    backfill.adset_id = payload.adset_id;
  }
  if (!existing.adset_name && payload.adset_name) {
    backfill.adset_name = payload.adset_name;
  }
  if (!existing.ad_id && payload.ad_id) backfill.ad_id = payload.ad_id;
  if (!existing.ad_name && payload.ad_name) backfill.ad_name = payload.ad_name;
  if (!existing.form_id && payload.form_id) backfill.form_id = payload.form_id;
  if (!existing.form_name && payload.form_name) {
    backfill.form_name = payload.form_name;
  }
  if (!existing.placement && payload.placement) {
    backfill.placement = payload.placement;
  }
  if (
    (!existing.project || existing.project === GENERAL_ENQUIRY_PROJECT) &&
    project &&
    project !== GENERAL_ENQUIRY_PROJECT
  ) {
    backfill.project = project;
  }
  if (!existing.meta_leadgen_id && payload.meta_leadgen_id) {
    backfill.meta_leadgen_id = payload.meta_leadgen_id.trim();
  }
  if (!existing.ctwa_clid && payload.ctwa_clid) {
    backfill.ctwa_clid = payload.ctwa_clid.trim();
  }
  if (!existing.fbc && payload.fbc) {
    backfill.fbc = payload.fbc.trim();
  }
  if (!existing.fbp && payload.fbp) {
    backfill.fbp = payload.fbp.trim();
  }
  if (!existing.event_source_url && payload.event_source_url) {
    backfill.event_source_url = payload.event_source_url.trim();
  }
  if (!existing.client_ip_address && (payload.client_ip_address || payload.ip_address)) {
    backfill.client_ip_address = (payload.client_ip_address || payload.ip_address || "").trim();
  }
  if (!existing.client_user_agent && (payload.client_user_agent || payload.user_agent)) {
    backfill.client_user_agent = (payload.client_user_agent || payload.user_agent || "").trim();
  }
  if (
    existing.source === "WhatsApp" &&
    source === "Meta Ads" &&
    (payload.ad_id ||
      payload.campaign_id ||
      payload.placement === "Meta CTWA (WhatsApp)")
  ) {
    backfill.source = "Meta Ads";
    if (payload.placement) backfill.placement = payload.placement;
  }

  const hasSourceChange = Boolean(existing.source && existing.source !== source);
  const hasAttributionUpgrade = hasSourceChange || Object.keys(backfill).length > 1;
  const isWhatsAppChatDelivery =
    source === "WhatsApp" ||
    (payload.placement ?? "").includes("WhatsApp") ||
    (payload.placement ?? "").includes("OpenWA");

  if (isWhatsAppChatDelivery && !hasAttributionUpgrade) {
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const [{ data: recentAct }, { data: recentEvt }] = await Promise.all([
      supabase
        .from("lead_activities")
        .select("id")
        .eq("lead_id", existing.id)
        .in("actor_name", ["WhatsApp", "Meta Ads"])
        .gte("created_at", since24h)
        .limit(1),
      supabase
        .from("webhook_events")
        .select("id")
        .eq("lead_id", existing.id)
        .in("source", ["WhatsApp", "Meta Ads"])
        .gte("created_at", since24h)
        .limit(1),
    ]);

    if (
      (recentAct && recentAct.length > 0) ||
      (recentEvt && recentEvt.length > 0)
    ) {
      return {
        statusCode: 200,
        body: {
          status: "deduplicated",
          suppressed: true,
          leadId: existing.id,
          source,
          project,
          adId: payload.ad_id ?? existing.ad_id ?? undefined,
          campaignId: payload.campaign_id ?? existing.campaign_id ?? undefined,
        },
      };
    }
  }

  // Always update lead source to the latest repeat inquiry source while keeping
  // the historical sources trail and preserving the previously assigned rep.
  const prevSources = Array.isArray(existing.previous_sources)
    ? (existing.previous_sources as string[])
    : [];
  const nextPrevSources =
    existing.source && existing.source !== source && !prevSources.includes(existing.source)
      ? [...prevSources, existing.source]
      : prevSources;

  const nextRepeatCount = Number(existing.repeat_count ?? 0) + 1;
  backfill.source = source;
  backfill.repeat_count = nextRepeatCount;
  backfill.last_repeat_at = new Date().toISOString();
  backfill.last_repeat_source = source;
  backfill.previous_sources = nextPrevSources;
  if (payload.placement) backfill.placement = payload.placement;
  // Never overwrite assigned_to or assigned_rep_name on repeat leads: the lead
  // stays with the same sales rep who already owned it.

  const attrTag = [
    payload.placement ? `Placement: ${payload.placement}` : "",
    payload.campaign_id ? `Campaign ID: ${payload.campaign_id}` : "",
    payload.ad_id ? `Ad ID: ${payload.ad_id}` : "",
  ]
    .filter(Boolean)
    .join(", ");

  const sourceChangeNote = hasSourceChange
    ? ` (source updated from ${existing.source} → ${source})`
    : "";
  const ownerNote = existing.assigned_to || existing.assigned_rep_name
    ? " Kept with existing assigned rep."
    : "";

  await supabase.from("lead_activities").insert({
    lead_id: existing.id,
    actor_name: source,
    action_type: "repeat_inquiry",
    summary: `Repeat inquiry #${nextRepeatCount} from ${source} for ${project}${sourceChangeNote}${attrTag ? ` (${attrTag})` : ""}${combinedNotes ? `: ${combinedNotes}` : ""}${ownerNote}`,
  });
  await supabase.from("leads").update(backfill).eq("id", existing.id);

  await supabase.from("webhook_events").insert({
    source,
    lead_name: name,
    phone,
    project,
    status: "deduplicated",
    lead_id: existing.id,
    message: `Merged repeat inquiry #${nextRepeatCount} into existing lead ${existing.id}${sourceChangeNote}.${ownerNote}`,
  });

  return {
    statusCode: 200,
    body: {
      status: "deduplicated",
      repeatCount: nextRepeatCount,
      leadId: existing.id,
      source,
      previousSource: hasSourceChange ? existing.source : undefined,
      project,
      assignedTo: existing.assigned_to ?? existing.assigned_rep_name ?? null,
      adId: payload.ad_id ?? existing.ad_id ?? undefined,
      campaignId: payload.campaign_id ?? existing.campaign_id ?? undefined,
    },
  };
}

export async function ingestNormalizedLead(
  supabase: SupabaseClient,
  payload: IncomingLeadPayload,
  url: URL,
  options?: { forcedSource?: LeadSource; request?: Request },
): Promise<{
  statusCode: number;
  body: Record<string, unknown>;
}> {
  const qName =
    url.searchParams.get("name") ||
    url.searchParams.get("full_name") ||
    url.searchParams.get("lead_name") ||
    "";
  const qPhone =
    url.searchParams.get("phone") ||
    url.searchParams.get("mobile") ||
    url.searchParams.get("phone_number") ||
    "";

  const combinedName = [payload.first_name, payload.last_name]
    .filter(Boolean)
    .join(" ");

  const name = (
    payload.name ||
    payload.fullName ||
    payload.full_name ||
    payload.lead_name ||
    payload.customer_name ||
    payload.customer ||
    payload.buyerName ||
    payload.buyer_name ||
    payload.cname ||
    combinedName ||
    qName ||
    ""
  ).trim();

  const phone = (
    payload.phone ||
    payload.phone_number ||
    payload.mobile ||
    payload.contact_no ||
    payload.buyerMobile ||
    payload.buyerPhone ||
    payload.buyer_mobile ||
    payload.cno ||
    payload.tel ||
    qPhone ||
    ""
  ).trim();

  const source = options?.forcedSource
    ? options.forcedSource
    : normalizeSource(
        payload.source || url.searchParams.get("source") || undefined,
      );

  const { catalog, routingConfig } =
    await readProjectRoutingCatalogAndConfig(supabase);

  const explicitProjectInput = (
    payload.project ||
    payload.project_name ||
    payload.projName ||
    payload.property_name ||
    payload.property ||
    url.searchParams.get("project") ||
    ""
  ).trim();

  const resolvedPlotInput = (
    payload.plotSize ||
    payload.plot_size ||
    payload.configuration ||
    ""
  ).trim();

  const resolution = resolveProjectWithCatalog(
    {
      explicitProject: explicitProjectInput || undefined,
      projectPreference: payload.project_preference,
      plotSizeRaw: resolvedPlotInput || undefined,
      campaignId: payload.campaign_id,
      campaignName: payload.campaign_name || payload.campaign,
      adsetId: payload.adset_id,
      adsetName: payload.adset_name,
      adId: payload.ad_id,
      adName: payload.ad_name,
      formId: payload.form_id,
      formName: payload.form_name,
      adHeadline: payload.ad_headline,
      adBody: payload.ad_body,
      notes: [
        payload.notes,
        payload.message,
        payload.comments,
        payload.remarks,
        payload.query,
      ]
        .filter(Boolean)
        .join("\n"),
      city:
        payload.city ||
        payload.location ||
        payload.locality ||
        url.searchParams.get("city") ||
        undefined,
      utmCampaign:
        payload.utm_campaign || url.searchParams.get("utm_campaign") || undefined,
      utmContent:
        payload.utm_content || url.searchParams.get("utm_content") || undefined,
      eventSourceUrl:
        payload.event_source_url ||
        url.searchParams.get("event_source_url") ||
        undefined,
      referrer: payload.referrer,
    },
    catalog,
    routingConfig,
  );

  const project = resolution.project;

  if (!name || !phone) {
    await supabase.from("webhook_events").insert({
      source,
      lead_name: name,
      phone,
      project,
      status: "error",
      message: "Missing required name or phone.",
    });
    return {
      statusCode: 400,
      body: { error: "Both 'name' and 'phone' are required." },
    };
  }

  const normalizedPhone = normalizePhoneDigits(phone);
  const rawNote = (
    payload.notes ||
    payload.message ||
    payload.comments ||
    payload.remarks ||
    payload.query ||
    ""
  ).trim();
  const utmSummary = buildUtmSummary(payload, url);
  const listingHint =
    explicitProjectInput &&
    explicitProjectInput.toLowerCase() !== project.toLowerCase() &&
    !rawNote.toLowerCase().includes(explicitProjectInput.toLowerCase())
      ? `Enquiry Listing: ${explicitProjectInput}`
      : "";
  const combinedNotes = [listingHint, rawNote, utmSummary]
    .filter(Boolean)
    .join("\n");

  const mergeCtx: ExistingLeadMergeContext = {
    normalizedPhone,
    name,
    phone,
    source,
    project,
    combinedNotes,
    payload,
  };

  return withPhoneLock(normalizedPhone, async () => {
    const mergedBeforeInsert = await tryMergeExistingLead(supabase, mergeCtx);
    if (mergedBeforeInsert) return mergedBeforeInsert;

    const queryAuto = url.searchParams.get("autoAssign");
    let shouldAutoAssign: boolean;
    if (typeof payload.autoAssign === "boolean") {
      shouldAutoAssign = payload.autoAssign;
    } else if (payload.autoAssign === "true" || queryAuto === "true") {
      shouldAutoAssign = true;
    } else if (payload.autoAssign === "false" || queryAuto === "false") {
      shouldAutoAssign = false;
    } else {
      shouldAutoAssign = await readWebhookAutoAssignSetting(supabase);
    }

    const assignedTo = shouldAutoAssign
      ? await selectRoundRobinRep(supabase, project)
      : null;

    const leadId = generateLeadId();
    const email = (
      payload.email ||
      payload.email_id ||
      payload.buyerEmail ||
      payload.buyer_email ||
      url.searchParams.get("email") ||
      ""
    ).trim();
    const city = (
      payload.city ||
      payload.location ||
      payload.locality ||
      url.searchParams.get("city") ||
      ""
    ).trim();
    const plotSize = (
      resolution.plotSize ||
      resolvedPlotInput ||
      "30×40 (1200 sq.ft)"
    ).trim();

    const assignedAtDisplay = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }).format(new Date());

    const visitDate = (payload.visit_date || payload.visitDate || "").trim();
    const pickupLoc = (payload.pickup || payload.pickupLocation || "").trim();
    const hasVisitBooking = Boolean(visitDate);

    const rawFbclid = (payload.fbclid || url.searchParams.get("fbclid") || "").trim();
    const resolvedFbc =
      (payload.fbc || url.searchParams.get("fbc") || "").trim() ||
      (rawFbclid ? `fb.1.${Date.now()}.${rawFbclid}` : "");
    const resolvedFbp = (payload.fbp || url.searchParams.get("fbp") || "").trim();
    const resolvedEventSourceUrl = (
      payload.event_source_url ||
      url.searchParams.get("event_source_url") ||
      ""
    ).trim();
    const resolvedMetaLeadgenId = payload.meta_leadgen_id?.trim() || "";
    const resolvedCtwaClid = payload.ctwa_clid?.trim() || "";
    const resolvedEventId = (payload.event_id || url.searchParams.get("event_id") || "").trim();

    // Capture client IP and User-Agent from explicit payload (PHP/Laravel visitor forwarding)
    // or directly from browser requests (skip server-side cURL/Guzzle User-Agents).
    const reqUaHeader = options?.request?.headers.get("user-agent")?.trim() || "";
    const isServerHttpClient =
      /^(curl|wget|python|node|undici|guzzle|php|go-http|java|postman|insomnia)/i.test(
        reqUaHeader,
      );
    const reqIpHeader =
      options?.request?.headers.get("cf-connecting-ip")?.trim() ||
      options?.request?.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      options?.request?.headers.get("x-real-ip")?.trim() ||
      "";
    const resolvedClientIp = (
      payload.client_ip_address ||
      payload.ip_address ||
      url.searchParams.get("client_ip_address") ||
      (!isServerHttpClient ? reqIpHeader : "")
    ).trim();
    const resolvedClientUa = (
      payload.client_user_agent ||
      payload.user_agent ||
      (!isServerHttpClient ? reqUaHeader : "")
    ).trim();

    const { error: insertError } = await supabase.from("leads").insert({
      id: leadId,
      name,
      phone,
      email,
      city,
      source,
      stage: hasVisitBooking ? "Visit Scheduled" : "New",
      qualification: hasVisitBooking ? "Warm" : "Pending",
      project,
      plot_size: plotSize,
      assigned_to: assignedTo,
      assigned_by: assignedTo ? "Auto-Assigned (Round-Robin)" : "Webhook Queue",
      assigned_at: assignedAtDisplay,
      last_call_outcome: "Not Called Yet",
      last_contact: "Not contacted",
      next_follow_up: hasVisitBooking ? `Visit on ${visitDate}` : "Call within 15 mins",
      follow_up_urgency: "Due Today",
      site_visit: hasVisitBooking
        ? {
            status: "Scheduled",
            date: visitDate,
            project,
            pickupRequired: Boolean(pickupLoc),
          }
        : { status: "None" },
      notes: combinedNotes || `Captured live from ${source}.`,
      avatar_color: "blue",
      campaign_id: payload.campaign_id?.trim() || null,
      campaign_name: (payload.campaign_name || payload.campaign)?.trim() || null,
      adset_id: payload.adset_id?.trim() || null,
      adset_name: payload.adset_name?.trim() || null,
      ad_id: payload.ad_id?.trim() || null,
      ad_name: payload.ad_name?.trim() || null,
      form_id: payload.form_id?.trim() || null,
      form_name: payload.form_name?.trim() || null,
      placement: payload.placement?.trim() || null,
      meta_leadgen_id: resolvedMetaLeadgenId || null,
      ctwa_clid: resolvedCtwaClid || null,
      fbc: resolvedFbc || null,
      fbp: resolvedFbp || null,
      event_source_url: resolvedEventSourceUrl || null,
      client_ip_address: resolvedClientIp || null,
      client_user_agent: resolvedClientUa || null,
    });

    if (insertError) {
      const isUniquePhoneConflict =
        insertError.code === "23505" ||
        insertError.message?.toLowerCase().includes("duplicate key");
      if (isUniquePhoneConflict) {
        const mergedOnConflict = await tryMergeExistingLead(supabase, mergeCtx);
        if (mergedOnConflict) return mergedOnConflict;
      }

      await supabase.from("webhook_events").insert({
        source,
        lead_name: name,
        phone,
        project,
        status: "error",
        message: insertError.message,
      });
      return { statusCode: 500, body: { error: insertError.message } };
    }

    await supabase.from("lead_activities").insert({
      lead_id: leadId,
      actor_name: source,
      action_type: "created",
      summary: `Lead ingested live from ${source} (${project})${utmSummary ? ` — ${utmSummary}` : ""}`,
    });

    await supabase.from("webhook_events").insert({
      source,
      lead_name: name,
      phone,
      project,
      status: "created",
      lead_id: leadId,
      message: `Created ${leadId} (${assignedTo ? "auto-assigned" : "Unassigned Queue"}).`,
    });

    // Only emit capture-time Meta CAPI for Meta-attributed leads (ctwa_clid, fbc, fbp)
    // or genuine Website submissions — skip third-party portals (Housing, Magicbricks, 99acres)
    // and Instant Forms (Meta already counts Instant Form Lead natively).
    const isEligibleCaptureChannel =
      !resolvedMetaLeadgenId &&
      Boolean(resolvedCtwaClid || resolvedFbc || resolvedFbp || source === "Website");

    if (isEligibleCaptureChannel) {
      try {
        const { dispatchMetaCapiEvent, readMetaCapiConfig } = await import(
          "@/lib/meta/capi"
        );
        const { config } = await readMetaCapiConfig(supabase);
        if (config.enabled && config.stageToggles.sendLeadOnCapture) {
          await dispatchMetaCapiEvent(
            supabase,
            {
              id: leadId,
              name,
              phone,
              email,
              city: city || "Bengaluru",
              source,
              stage: hasVisitBooking ? "Visit Scheduled" : "New",
              qualification: hasVisitBooking ? "Warm" : "Pending",
              project,
              plotSize: plotSize as PlotSizePref,
              assignedTo: assignedTo ?? "unassigned",
              assignedBy: assignedTo ? "Auto-Assigned (Round-Robin)" : "Webhook Queue",
              assignedAt: assignedAtDisplay,
              lastCallOutcome: "Not Called Yet",
              lastContact: "Not contacted",
              nextFollowUp: hasVisitBooking ? `Visit on ${visitDate}` : "Call within 15 mins",
              followUpUrgency: "Due Today",
              siteVisit: hasVisitBooking
                ? { status: "Scheduled", date: visitDate, project, pickupRequired: Boolean(pickupLoc) }
                : { status: "None" },
              notes: combinedNotes || `Captured live from ${source}.`,
              avatarColor: "blue",
              ctwaClid: resolvedCtwaClid || undefined,
              fbc: resolvedFbc || undefined,
              fbp: resolvedFbp || undefined,
              eventSourceUrl: resolvedEventSourceUrl || undefined,
              clientIpAddress: resolvedClientIp || undefined,
              clientUserAgent: resolvedClientUa || undefined,
            },
            resolvedCtwaClid ? "LeadSubmitted" : "Lead",
            { eventIdOverride: resolvedEventId || undefined },
          );
        }
      } catch {
        // Non-blocking: CAPI failures are logged internally and never break webhook capture
      }
    }

    return {
      statusCode: 201,
      body: {
        status: "created",
        leadId,
        source,
        project,
        assignedTo: assignedTo ?? "unassigned",
      },
    };
  });
}

export async function handleStandardWebhookPost(
  request: Request,
  options?: { forcedSource?: LeadSource },
) {
  const headers = getCorsHeaders(request);
  const supabase = createServiceSupabase();
  if (!supabase) {
    return NextResponse.json(
      {
        error:
          "Server webhook requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.",
      },
      { status: 503, headers },
    );
  }

  let rawBody: Record<string, unknown>;
  try {
    rawBody = await parseIncomingBody(request);
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON or form payload." },
      { status: 400, headers },
    );
  }

  const url = new URL(request.url);
  const body = unwrapVendorPayload(rawBody);

  const authorized = await verifyWebhookAuth(request, supabase, body, url);
  if (!authorized) {
    return NextResponse.json(
      { error: "Unauthorized webhook secret." },
      { status: 401, headers },
    );
  }

  const result = await ingestNormalizedLead(supabase, body, url, {
    ...options,
    request,
  });
  return NextResponse.json(result.body, {
    status: result.statusCode,
    headers,
  });
}
