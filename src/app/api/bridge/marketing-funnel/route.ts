import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import {
  createServiceSupabase,
  getCorsHeaders,
} from "@/lib/crm/ingest-lead";
import {
  buildMarketingFunnel,
  parseMarketingFunnelFilters,
  type BridgeLeadRow,
  type MarketingFunnelFilters,
} from "@/lib/crm/marketing-funnel";

const PAGE_SIZE = 1000;
const MAX_PAGES = 50; // Safety ceiling: 50,000 leads per bridge request.

const BRIDGE_SELECT_COLUMNS =
  "id, source, stage, qualification, project, created_at, assigned_at, site_visit, campaign_id, campaign_name, adset_id, adset_name, ad_id, ad_name, form_id, form_name";

function extractBridgeKey(request: Request): string {
  const authHeader = request.headers.get("authorization") ?? "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  return (
    request.headers.get("x-api-key")?.trim() ||
    request.headers.get("x-bridge-api-key")?.trim() ||
    ""
  );
}

function keysMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const hashA = createHash("sha256").update(provided).digest();
  const hashB = createHash("sha256").update(expected).digest();
  return timingSafeEqual(hashA, hashB);
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function withBridgeHeaders(request: Request): HeadersInit {
  return {
    ...getCorsHeaders(request),
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, x-api-key, x-bridge-api-key",
    "Cache-Control": "no-store",
  };
}

async function fetchBridgeLeads(
  supabase: NonNullable<ReturnType<typeof createServiceSupabase>>,
  filters: MarketingFunnelFilters,
): Promise<{ rows: BridgeLeadRow[]; error?: string }> {
  const allRows: BridgeLeadRow[] = [];

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const start = page * PAGE_SIZE;
    const end = start + PAGE_SIZE - 1;

    let query = supabase
      .from("leads")
      .select(BRIDGE_SELECT_COLUMNS)
      .order("id", { ascending: true })
      .range(start, end);

    if (filters.dateField === "created") {
      if (filters.fromIso) query = query.gte("created_at", filters.fromIso);
      if (filters.toIso) query = query.lte("created_at", filters.toIso);
    }
    if (filters.campaignId) {
      query = query.eq("campaign_id", filters.campaignId);
    }
    if (filters.adsetId) {
      query = query.eq("adset_id", filters.adsetId);
    }
    if (filters.adId) {
      query = query.eq("ad_id", filters.adId);
    }
    if (filters.formId) {
      query = query.eq("form_id", filters.formId);
    }
    if (filters.source) {
      query = query.ilike("source", escapeLike(filters.source));
    }
    if (filters.project) {
      query = query.ilike("project", escapeLike(filters.project));
    }

    const { data, error } = await query;
    if (error) {
      return { rows: [], error: error.message };
    }

    const chunk = (data ?? []) as BridgeLeadRow[];
    allRows.push(...chunk);

    if (chunk.length < PAGE_SIZE) {
      break;
    }
  }

  return { rows: allRows };
}

export async function OPTIONS(request: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: withBridgeHeaders(request),
  });
}

export async function GET(request: Request) {
  const headers = withBridgeHeaders(request);
  const configuredKey = process.env.CRM_BRIDGE_API_KEY?.trim();

  if (!configuredKey) {
    return NextResponse.json(
      {
        error:
          "CRM Bridge API is not configured. Set CRM_BRIDGE_API_KEY on the server.",
      },
      { status: 503, headers },
    );
  }

  const providedKey = extractBridgeKey(request);
  if (!keysMatch(providedKey, configuredKey)) {
    return NextResponse.json(
      { error: "Unauthorized. Provide a valid CRM Bridge API key." },
      { status: 401, headers },
    );
  }

  const supabase = createServiceSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Database service credentials are not configured." },
      { status: 503, headers },
    );
  }

  const url = new URL(request.url);
  const parsed = parseMarketingFunnelFilters(url.searchParams);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400, headers });
  }

  const { rows, error } = await fetchBridgeLeads(supabase, parsed.filters);
  if (error) {
    console.error("[CRM Bridge] Failed to query marketing funnel:", error);
    return NextResponse.json(
      { error: "Failed to load marketing funnel metrics." },
      { status: 500, headers },
    );
  }

  const payload = buildMarketingFunnel(rows, parsed.filters);
  return NextResponse.json(payload, { status: 200, headers });
}
