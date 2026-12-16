import { NextResponse } from "next/server";
import { GENERAL_ENQUIRY_PROJECT } from "@/data/crm-data";
import { createServiceSupabase } from "@/lib/crm/ingest-lead";
import {
  readProjectRoutingCatalogAndConfig,
  resolveProjectWithCatalog,
} from "@/lib/crm/project-router";

async function authorizeAdmin(
  request: Request,
  supabase: ReturnType<typeof createServiceSupabase>,
): Promise<boolean> {
  if (!supabase) return false;
  const configuredSecret = process.env.CRM_WEBHOOK_SECRET;
  const headerSecret = request.headers.get("x-webhook-secret");
  if (configuredSecret && headerSecret === configuredSecret) return true;

  const authHeader = request.headers.get("authorization") ?? "";
  const bearer = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (!bearer) return false;

  const { data: authData } = await supabase.auth.getUser(bearer);
  if (!authData.user?.id) return false;

  const { data: prof } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", authData.user.id)
    .maybeSingle();

  return Boolean(prof?.role === "Admin" && prof?.is_active);
}

export async function POST(request: Request) {
  const supabase = createServiceSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase service role key missing." },
      { status: 503 },
    );
  }

  const ok = await authorizeAdmin(request, supabase);
  if (!ok) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    includeRecentAttributed?: boolean;
  };

  const { catalog, routingConfig } =
    await readProjectRoutingCatalogAndConfig(supabase);

  let query = supabase
    .from("leads")
    .select(
      "id, project, campaign_id, campaign_name, adset_id, adset_name, ad_id, ad_name, form_id, form_name, notes, city, event_source_url",
    )
    .limit(1000);

  if (body.includeRecentAttributed) {
    query = query.or(
      `project.eq.${GENERAL_ENQUIRY_PROJECT},created_at.gte.2026-12-08T00:00:00Z`,
    );
  } else {
    query = query.eq("project", GENERAL_ENQUIRY_PROJECT);
  }

  const { data: rows, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let updatedCount = 0;
  const scannedCount = rows?.length ?? 0;

  for (const row of rows ?? []) {
    const res = resolveProjectWithCatalog(
      {
        campaignId: row.campaign_id ?? undefined,
        campaignName: row.campaign_name ?? undefined,
        adsetId: row.adset_id ?? undefined,
        adsetName: row.adset_name ?? undefined,
        adId: row.ad_id ?? undefined,
        adName: row.ad_name ?? undefined,
        formId: row.form_id ?? undefined,
        formName: row.form_name ?? undefined,
        notes: row.notes ?? undefined,
        city: row.city ?? undefined,
        eventSourceUrl: row.event_source_url ?? undefined,
      },
      catalog,
      routingConfig,
    );

    if (res.matchedBy !== "fallback" && res.project !== row.project) {
      const { error: updErr } = await supabase
        .from("leads")
        .update({
          project: res.project,
          ...(res.plotSize ? { plot_size: res.plotSize } : {}),
          updated_at: new Date().toISOString(),
        })
        .eq("id", row.id);
      if (!updErr) {
        updatedCount += 1;
      }
    }
  }

  return NextResponse.json({
    ok: true,
    scannedCount,
    updatedCount,
  });
}
