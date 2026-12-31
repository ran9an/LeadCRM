import { NextResponse } from "next/server";
import {
  createServiceSupabase,
  getCorsHeaders,
  ingestNormalizedLead,
  parseIncomingBody,
  unwrapVendorPayload,
  verifyWebhookAuth,
  type IncomingLeadPayload,
} from "@/lib/crm/ingest-lead";

function readStringField(
  raw: Record<string, unknown>,
  keys: string[],
): string {
  for (const key of keys) {
    const val = raw[key];
    if (typeof val === "string" && val.trim()) {
      return val.trim();
    }
  }
  return "";
}

function enrichSocialPayload(
  rawBody: Record<string, unknown>,
  base: IncomingLeadPayload,
): IncomingLeadPayload {
  const platform = readStringField(rawBody, [
    "platform",
    "channel",
    "social_platform",
    "social_channel",
  ]);
  const interactionType = readStringField(rawBody, [
    "interaction_type",
    "interaction",
    "entry_type",
    "type",
  ]);
  const handle = readStringField(rawBody, [
    "handle",
    "username",
    "user_handle",
    "social_handle",
  ]);
  const profileUrl = readStringField(rawBody, ["profile_url", "profile_link"]);
  const postUrl = readStringField(rawBody, [
    "post_url",
    "post_link",
    "permalink",
    "media_url",
  ]);
  const postId = readStringField(rawBody, ["post_id", "media_id"]);
  const commentText = readStringField(rawBody, [
    "comment_text",
    "dm_text",
    "comment",
    "reply",
  ]);

  const placementLabel =
    base.placement?.trim() ||
    [platform, interactionType].filter(Boolean).join(" ") ||
    "Social Media";

  const detailLines = [
    platform ? `Platform: ${platform}` : "",
    interactionType ? `Interaction: ${interactionType}` : "",
    handle ? `Handle: ${handle.startsWith("@") ? handle : `@${handle}`}` : "",
    commentText ? `Social Message: ${commentText}` : "",
    postUrl ? `Post URL: ${postUrl}` : "",
    postId ? `Post ID: ${postId}` : "",
    profileUrl ? `Profile: ${profileUrl}` : "",
  ].filter(Boolean);

  const existingNotes = (
    base.notes ||
    base.message ||
    base.comments ||
    base.remarks ||
    base.query ||
    ""
  ).trim();

  return {
    ...base,
    placement: placementLabel,
    referrer: base.referrer || postUrl || profileUrl || undefined,
    notes: [existingNotes, ...detailLines].filter(Boolean).join("\n") || undefined,
  };
}

export async function OPTIONS(request: Request) {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders(request) });
}

export async function GET() {
  return NextResponse.json({ ok: true, source: "Social Media" });
}

export async function POST(request: Request) {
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
  const unwrapped = unwrapVendorPayload(rawBody);
  const authorized = await verifyWebhookAuth(request, supabase, unwrapped, url);
  if (!authorized) {
    return NextResponse.json(
      { error: "Unauthorized webhook secret." },
      { status: 401, headers },
    );
  }

  const enriched = enrichSocialPayload(rawBody, unwrapped);
  const result = await ingestNormalizedLead(supabase, enriched, url, {
    forcedSource: "Social Media",
    request,
  });

  return NextResponse.json(result.body, {
    status: result.statusCode,
    headers,
  });
}
