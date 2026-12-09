import { NextResponse } from "next/server";
import {
  createServiceSupabase,
  getCorsHeaders,
  handleStandardWebhookPost,
  readMetaConfig,
  readWebhookAutoAssignSetting,
} from "@/lib/crm/ingest-lead";

export async function OPTIONS(request: Request) {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders(request) });
}

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const secretRequired = Boolean(process.env.CRM_WEBHOOK_SECRET);

  const supabase = createServiceSupabase();
  let autoAssignEnabled = false;
  let metaConfigured = false;
  if (supabase) {
    const [autoAssign, metaCfg] = await Promise.all([
      readWebhookAutoAssignSetting(supabase),
      readMetaConfig(supabase),
    ]);
    autoAssignEnabled = autoAssign;
    metaConfigured = Boolean(metaCfg.verifyToken && metaCfg.pageAccessToken);
  }

  return NextResponse.json({
    ok: Boolean(supabaseUrl && serviceKey),
    serviceRoleConfigured: Boolean(serviceKey),
    supabaseUrlConfigured: Boolean(supabaseUrl),
    secretRequired,
    autoAssignEnabled,
    metaConfigured,
  });
}

export async function POST(request: Request) {
  return handleStandardWebhookPost(request);
}
