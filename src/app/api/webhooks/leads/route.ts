import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { generateLeadId, normalizePhoneDigits, type LeadSource } from "@/data/crm-data";

interface IncomingLeadPayload {
  name?: string;
  full_name?: string;
  lead_name?: string;
  customer_name?: string;
  phone?: string;
  phone_number?: string;
  mobile?: string;
  contact_no?: string;
  email?: string;
  email_id?: string;
  city?: string;
  location?: string;
  source?: string;
  project?: string;
  campaign_name?: string;
  plotSize?: string;
  plot_size?: string;
  notes?: string;
  message?: string;
  comments?: string;
  autoAssign?: boolean | string;
  google_key?: string;
  secret?: string;
}

const KNOWN_SOURCES: { match: string[]; canonical: LeadSource }[] = [
  { match: ["meta", "facebook", "fb", "instagram", "ig"], canonical: "Meta Ads" },
  { match: ["google"], canonical: "Google Ads" },
  { match: ["housing"], canonical: "Housing.com" },
  { match: ["magicbricks", "magic bricks", "mb"], canonical: "Magicbricks" },
  { match: ["99acres", "99 acres", "ninety nine"], canonical: "99acres" },
  { match: ["whatsapp", "wa", "wati", "interakt", "aisensy"], canonical: "WhatsApp" },
  { match: ["referral", "refer", "partner", "broker"], canonical: "Referral" },
  { match: ["website", "web", "landing", "greencounty", "alokadevelopers"], canonical: "Website" },
];

function normalizeSource(rawSource?: string): LeadSource {
  const value = (rawSource ?? "").trim().toLowerCase();
  if (!value) return "Website";
  for (const entry of KNOWN_SOURCES) {
    if (entry.match.some((kw) => value.includes(kw))) {
      return entry.canonical;
    }
  }
  return "Website";
}

function normalizeProject(rawProject?: string, rawCampaign?: string): string {
  const combined = `${rawProject ?? ""} ${rawCampaign ?? ""}`.trim();
  const lower = combined.toLowerCase();
  if (lower.includes("bhumika") || lower.includes("panorama")) {
    return "Bhumika Panorama Enclave Phase I";
  }
  if (lower.includes("green") || lower.includes("county")) {
    return "Aloka Green County";
  }
  const explicit = (rawProject ?? "").trim();
  return explicit || "Aloka Green County";
}

function unwrapVendorPayload(raw: Record<string, unknown>): IncomingLeadPayload {
  // 1. Google Ads Lead Form webhook (user_column_data)
  if (Array.isArray(raw.user_column_data)) {
    const colMap = new Map<string, string>();
    for (const item of raw.user_column_data as Array<{
      column_id?: string;
      string_value?: string;
    }>) {
      if (item.column_id && item.string_value) {
        colMap.set(item.column_id.toUpperCase(), String(item.string_value));
      }
    }
    return {
      name:
        colMap.get("FULL_NAME") ||
        [colMap.get("FIRST_NAME"), colMap.get("LAST_NAME")].filter(Boolean).join(" "),
      phone: colMap.get("PHONE_NUMBER") || colMap.get("USER_PHONE") || "",
      email: colMap.get("EMAIL") || colMap.get("USER_EMAIL") || "",
      city: colMap.get("CITY") || colMap.get("REGION") || "",
      source: "Google Ads",
      campaign_name:
        typeof raw.campaign_id === "string" ? raw.campaign_id : undefined,
      google_key: typeof raw.google_key === "string" ? raw.google_key : undefined,
      notes: `Google Ads Lead Form (form_id: ${String(raw.form_id ?? "unknown")})`,
    };
  }

  // 2. Meta Lead Ads raw field_data ([{ name, values: [...] }])
  if (Array.isArray(raw.field_data)) {
    const metaMap = new Map<string, string>();
    for (const field of raw.field_data as Array<{ name?: string; values?: unknown[] }>) {
      if (field.name && Array.isArray(field.values) && field.values[0] !== undefined) {
        metaMap.set(field.name.toLowerCase(), String(field.values[0]));
      }
    }
    return {
      name: metaMap.get("full_name") || metaMap.get("name") || "",
      phone: metaMap.get("phone_number") || metaMap.get("phone") || "",
      email: metaMap.get("email") || "",
      city: metaMap.get("city") || "",
      source: "Meta Ads",
      campaign_name:
        typeof raw.campaign_name === "string" ? raw.campaign_name : undefined,
      notes:
        typeof raw.form_name === "string"
          ? `Meta Lead Form: ${raw.form_name}`
          : undefined,
    };
  }

  return raw as IncomingLeadPayload;
}

async function parseIncomingBody(request: Request): Promise<Record<string, unknown>> {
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
  const json = (await request.json()) as Record<string, unknown>;
  return json && typeof json === "object" ? json : {};
}

async function readWebhookAutoAssignSetting(supabase: SupabaseClient): Promise<boolean> {
  try {
    const { data } = await supabase
      .from("crm_settings")
      .select("value")
      .eq("key", "webhook_routing")
      .maybeSingle();
    const value = data?.value as { autoAssign?: boolean } | null | undefined;
    return value?.autoAssign === true;
  } catch {
    return false;
  }
}

async function selectBalancedRep(
  supabase: SupabaseClient,
  project: string,
): Promise<string | null> {
  const { data: reps } = await supabase
    .from("profiles")
    .select("id, assigned_projects")
    .eq("role", "Sales Representative")
    .eq("is_active", true);

  if (!reps || reps.length === 0) return null;

  const eligible = reps.filter((r) =>
    Array.isArray(r.assigned_projects) ? r.assigned_projects.includes(project) : false,
  );
  const pool = eligible.length > 0 ? eligible : reps;
  const poolIds = pool.map((r) => r.id as string);

  // Pick the active eligible rep with the fewest current New/active leads
  const { data: recentLeads } = await supabase
    .from("leads")
    .select("assigned_to")
    .in("assigned_to", poolIds)
    .neq("stage", "Not Interested");

  const counts = new Map<string, number>(poolIds.map((id) => [id, 0]));
  for (const row of recentLeads ?? []) {
    const repId = row.assigned_to as string | null;
    if (repId && counts.has(repId)) {
      counts.set(repId, (counts.get(repId) ?? 0) + 1);
    }
  }

  let bestId = poolIds[0];
  let minCount = counts.get(bestId) ?? 0;
  for (const id of poolIds) {
    const c = counts.get(id) ?? 0;
    if (c < minCount) {
      minCount = c;
      bestId = id;
    }
  }
  return bestId;
}

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const secretRequired = Boolean(process.env.CRM_WEBHOOK_SECRET);

  let autoAssignEnabled = false;
  if (supabaseUrl && serviceKey) {
    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    autoAssignEnabled = await readWebhookAutoAssignSetting(supabase);
  }

  return NextResponse.json({
    ok: Boolean(supabaseUrl && serviceKey),
    serviceRoleConfigured: Boolean(serviceKey),
    supabaseUrlConfigured: Boolean(supabaseUrl),
    secretRequired,
    autoAssignEnabled,
  });
}

export async function POST(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json(
      {
        error:
          "Server webhook requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.",
      },
      { status: 503 },
    );
  }

  let rawBody: Record<string, unknown>;
  try {
    rawBody = await parseIncomingBody(request);
  } catch {
    return NextResponse.json({ error: "Invalid JSON or form payload." }, { status: 400 });
  }

  const url = new URL(request.url);
  const body = unwrapVendorPayload(rawBody);

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const configuredSecret = process.env.CRM_WEBHOOK_SECRET;
  if (configuredSecret) {
    const headerSecret = request.headers.get("x-webhook-secret");
    const querySecret = url.searchParams.get("secret");
    const payloadSecret = body.google_key || body.secret;

    let authorized =
      headerSecret === configuredSecret ||
      querySecret === configuredSecret ||
      payloadSecret === configuredSecret;

    // Allow authenticated Admin users clicking "Test Endpoint" inside #sources
    if (!authorized) {
      const authHeader = request.headers.get("authorization") ?? "";
      const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
      if (bearer) {
        const { data: authData } = await supabase.auth.getUser(bearer);
        if (authData.user?.id) {
          const { data: prof } = await supabase
            .from("profiles")
            .select("role, is_active")
            .eq("id", authData.user.id)
            .maybeSingle();
          if (prof?.role === "Admin" && prof?.is_active) {
            authorized = true;
          }
        }
      }
    }

    if (!authorized) {
      return NextResponse.json({ error: "Unauthorized webhook secret." }, { status: 401 });
    }
  }

  const name = (
    body.name ||
    body.full_name ||
    body.lead_name ||
    body.customer_name ||
    ""
  ).trim();
  const phone = (
    body.phone ||
    body.phone_number ||
    body.mobile ||
    body.contact_no ||
    ""
  ).trim();
  const source = normalizeSource(
    body.source || url.searchParams.get("source") || undefined,
  );
  const project = normalizeProject(
    body.project || url.searchParams.get("project") || undefined,
    body.campaign_name,
  );

  if (!name || !phone) {
    await supabase.from("webhook_events").insert({
      source,
      lead_name: name,
      phone,
      project,
      status: "error",
      message: "Missing required name or phone.",
    });
    return NextResponse.json(
      { error: "Both 'name' and 'phone' are required." },
      { status: 400 },
    );
  }

  const normalizedPhone = normalizePhoneDigits(phone);

  // Deduplicate by normalized 10-digit phone number
  if (normalizedPhone.length >= 10) {
    const { data: existing } = await supabase
      .from("leads")
      .select("id, name, assigned_to")
      .eq("phone_normalized", normalizedPhone)
      .limit(1)
      .maybeSingle();

    if (existing) {
      const noteDetail = (body.notes || body.message || body.comments || "").trim();
      await supabase.from("lead_activities").insert({
        lead_id: existing.id,
        actor_name: source,
        action_type: "repeat_inquiry",
        summary: `Repeat inquiry from ${source} for ${project}${noteDetail ? `: ${noteDetail}` : ""}`,
      });
      await supabase
        .from("leads")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", existing.id);

      await supabase.from("webhook_events").insert({
        source,
        lead_name: name,
        phone,
        project,
        status: "deduplicated",
        lead_id: existing.id,
        message: `Merged repeat inquiry into existing lead ${existing.id}.`,
      });

      return NextResponse.json({
        status: "deduplicated",
        leadId: existing.id,
      });
    }
  }

  // Determine routing: explicit payload/query override first, otherwise Admin CRM toggle (default: Unassigned Queue)
  const queryAuto = url.searchParams.get("autoAssign");
  let shouldAutoAssign: boolean;
  if (typeof body.autoAssign === "boolean") {
    shouldAutoAssign = body.autoAssign;
  } else if (body.autoAssign === "true" || queryAuto === "true") {
    shouldAutoAssign = true;
  } else if (body.autoAssign === "false" || queryAuto === "false") {
    shouldAutoAssign = false;
  } else {
    shouldAutoAssign = await readWebhookAutoAssignSetting(supabase);
  }

  const assignedTo = shouldAutoAssign
    ? await selectBalancedRep(supabase, project)
    : null;

  const leadId = generateLeadId();
  const email = (body.email || body.email_id || "").trim();
  const city = (body.city || body.location || "").trim();
  const plotSize = (body.plotSize || body.plot_size || "30×40 (1200 sq.ft)").trim();
  const notes = (body.notes || body.message || body.comments || "").trim();
  const assignedAtDisplay = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  const { error: insertError } = await supabase.from("leads").insert({
    id: leadId,
    name,
    phone,
    email,
    city,
    source,
    stage: "New",
    qualification: "Pending",
    project,
    plot_size: plotSize,
    assigned_to: assignedTo,
    assigned_by: assignedTo ? "Auto-Assigned (Round-Robin)" : "Webhook Queue",
    assigned_at: assignedAtDisplay,
    last_call_outcome: "Not Called Yet",
    last_contact: "Not contacted",
    next_follow_up: "Call within 15 mins",
    follow_up_urgency: "Due Today",
    site_visit: { status: "None" },
    notes: notes || `Captured live from ${source}.`,
    avatar_color: "blue",
  });

  if (insertError) {
    await supabase.from("webhook_events").insert({
      source,
      lead_name: name,
      phone,
      project,
      status: "error",
      message: insertError.message,
    });
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  await supabase.from("lead_activities").insert({
    lead_id: leadId,
    actor_name: source,
    action_type: "created",
    summary: `Lead ingested live from ${source} (${project})`,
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

  return NextResponse.json(
    { status: "created", leadId, assignedTo: assignedTo ?? "unassigned" },
    { status: 201 },
  );
}
