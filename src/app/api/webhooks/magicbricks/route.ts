import { NextResponse } from "next/server";
import {
  createServiceSupabase,
  getCorsHeaders,
  handleStandardWebhookPost,
  ingestNormalizedLead,
  verifyWebhookAuth,
} from "@/lib/crm/ingest-lead";

export async function OPTIONS(request: Request) {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders(request) });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (url.searchParams.get("name") || url.searchParams.get("mobile") || url.searchParams.get("phone")) {
    const supabase = createServiceSupabase();
    if (!supabase) {
      return NextResponse.json({ error: "Server Supabase configuration missing." }, { status: 503 });
    }
    const ok = await verifyWebhookAuth(request, supabase, {}, url);
    if (!ok) {
      return NextResponse.json({ error: "Unauthorized webhook secret." }, { status: 401 });
    }
    const res = await ingestNormalizedLead(supabase, {}, url, { forcedSource: "Magicbricks" });
    return NextResponse.json(res.body, { status: res.statusCode });
  }
  return NextResponse.json({ ok: true, source: "Magicbricks" });
}

export async function POST(request: Request) {
  return handleStandardWebhookPost(request, { forcedSource: "Magicbricks" });
}
