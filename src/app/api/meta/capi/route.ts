import { NextResponse } from "next/server";
import { createServiceSupabase } from "@/lib/crm/ingest-lead";
import {
  dispatchMetaCapiEvent,
  readMetaCapiConfig,
  resolveEventsForLeadUpdate,
  type DispatchCapiResult,
} from "@/lib/meta/capi";
import {
  mapDbLead,
  mapDbMetaCapiEvent,
  type DbLeadRow,
  type DbMetaCapiEventRow,
} from "@/lib/supabase/mappers";
import type { Lead } from "@/data/crm-data";

async function authorizeRequest(
  request: Request,
  supabase: ReturnType<typeof createServiceSupabase>,
): Promise<{
  ok: boolean;
  isAdmin: boolean;
  userId?: string;
}> {
  if (!supabase) return { ok: false, isAdmin: false };

  const configuredSecret = process.env.CRM_WEBHOOK_SECRET;
  const headerSecret = request.headers.get("x-webhook-secret");
  if (configuredSecret && headerSecret === configuredSecret) {
    return { ok: true, isAdmin: true };
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const bearer = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (!bearer) return { ok: false, isAdmin: false };

  const { data: authData } = await supabase.auth.getUser(bearer);
  if (!authData.user?.id) return { ok: false, isAdmin: false };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (!profile?.is_active) return { ok: false, isAdmin: false };
  return {
    ok: true,
    isAdmin: profile.role === "Admin",
    userId: authData.user.id,
  };
}

export async function GET(request: Request) {
  const supabase = createServiceSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase service role key missing." },
      { status: 503 },
    );
  }

  const auth = await authorizeRequest(request, supabase);
  if (!auth.ok || !auth.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const [{ config, accessToken, usingFallbackPageToken }, { data: logs }] =
    await Promise.all([
      readMetaCapiConfig(supabase),
      supabase
        .from("meta_capi_events")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  return NextResponse.json({
    ok: true,
    configured: Boolean(accessToken),
    usingFallbackPageToken,
    config: {
      ...config,
      // Never return raw secret tokens over GET
      capiAccessToken: config.capiAccessToken ? "••••••••" : "",
    },
    logs: ((logs ?? []) as DbMetaCapiEventRow[]).map(mapDbMetaCapiEvent),
  });
}

export async function POST(request: Request) {
  const supabase = createServiceSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase service role key missing." },
      { status: 503 },
    );
  }

  const auth = await authorizeRequest(request, supabase);
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: {
    leadId?: string;
    eventName?: string;
    previousStage?: Lead["stage"];
    previousQualification?: Lead["qualification"];
    previousSiteVisitStatus?: Lead["siteVisit"]["status"];
    testEventCode?: string;
    isTest?: boolean;
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Test mode: allow Admins to fire a synthetic test event directly to Meta Events Manager
  if (body.isTest) {
    if (!auth.isAdmin) {
      return NextResponse.json(
        { error: "Admin access required for CAPI test events." },
        { status: 403 },
      );
    }

    const syntheticLead: Lead = {
      id: `TEST-${Date.now().toString().slice(-6)}`,
      name: "Aloka Test Buyer",
      phone: "+91 98450 00001",
      email: "test-capi@alokadevelopers.com",
      city: "Bengaluru",
      source: "Website",
      stage: "Qualified",
      qualification: "Hot",
      project: "Aloka Green County",
      plotSize: "30×40 (1200 sq.ft)",
      assignedTo: "unassigned",
      assignedBy: "CAPI Test",
      assignedAt: "Today",
      lastCallOutcome: "Connected - Interested",
      lastContact: "Just now",
      nextFollowUp: "Tomorrow",
      followUpUrgency: "Due Today",
      siteVisit: { status: "None" },
      notes: "Synthetic test event from Aloka CRM CAPI Settings",
      avatarColor: "blue",
    };

    const result = await dispatchMetaCapiEvent(
      supabase,
      syntheticLead,
      body.eventName?.trim() || "QualifiedLead",
      {
        testEventCodeOverride: body.testEventCode,
        ignoreStageToggles: true,
        skipDedupe: true,
      },
    );

    return NextResponse.json(
      { ok: result.status === "sent", results: [result] },
      { status: result.status === "sent" ? 200 : 502 },
    );
  }

  if (!body.leadId) {
    return NextResponse.json(
      { error: "leadId is required." },
      { status: 400 },
    );
  }

  const { data: row, error: fetchError } = await supabase
    .from("leads")
    .select("*")
    .eq("id", body.leadId)
    .maybeSingle();

  if (fetchError || !row) {
    return NextResponse.json(
      { error: fetchError?.message || "Lead not found." },
      { status: 404 },
    );
  }

  const lead = mapDbLead(row as DbLeadRow);

  // Sales reps may only trigger CAPI for leads assigned to them (or unassigned leads)
  if (
    !auth.isAdmin &&
    auth.userId &&
    lead.assignedTo !== "unassigned" &&
    lead.assignedTo !== auth.userId
  ) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { config } = await readMetaCapiConfig(supabase);

  let eventNames: string[];
  if (body.eventName?.trim()) {
    eventNames = [body.eventName.trim()];
  } else {
    const previousSnapshot: Lead | null =
      body.previousStage || body.previousQualification || body.previousSiteVisitStatus
        ? {
            ...lead,
            stage: body.previousStage ?? lead.stage,
            qualification: body.previousQualification ?? lead.qualification,
            siteVisit: {
              ...lead.siteVisit,
              status: body.previousSiteVisitStatus ?? lead.siteVisit.status,
            },
          }
        : null;
    eventNames = resolveEventsForLeadUpdate(lead, previousSnapshot, config);
  }

  if (eventNames.length === 0) {
    return NextResponse.json({
      ok: true,
      results: [],
      message: "No CAPI conversion event matched this stage transition.",
    });
  }

  const results: DispatchCapiResult[] = [];
  for (const eventName of eventNames) {
    results.push(
      await dispatchMetaCapiEvent(supabase, lead, eventName, {
        testEventCodeOverride: body.testEventCode,
      }),
    );
  }

  return NextResponse.json({ ok: true, results });
}
