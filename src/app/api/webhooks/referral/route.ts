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

function enrichReferralPayload(
  rawBody: Record<string, unknown>,
  base: IncomingLeadPayload,
): IncomingLeadPayload {
  const referrerName = readStringField(rawBody, [
    "referrer_name",
    "referred_by",
    "referredBy",
    "partner_name",
    "broker_name",
    "channel_partner",
  ]);
  const referrerPhone = readStringField(rawBody, [
    "referrer_phone",
    "referred_by_phone",
    "referredByPhone",
    "partner_phone",
    "broker_phone",
  ]);
  const referrerEmail = readStringField(rawBody, [
    "referrer_email",
    "referred_by_email",
    "partner_email",
  ]);
  const referralCode = readStringField(rawBody, [
    "referral_code",
    "referralCode",
    "ref_code",
  ]);
  const relationship = readStringField(rawBody, [
    "relationship",
    "referrer_type",
    "referral_type",
  ]);

  const placementLabel =
    base.placement?.trim() ||
    (relationship ? `Referral (${relationship})` : "Referral");

  const detailLines = [
    referrerName ? `Referred By: ${referrerName}` : "",
    referrerPhone ? `Referrer Phone: ${referrerPhone}` : "",
    referrerEmail ? `Referrer Email: ${referrerEmail}` : "",
    referralCode ? `Referral Code: ${referralCode}` : "",
    relationship ? `Relationship: ${relationship}` : "",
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
    notes: [existingNotes, ...detailLines].filter(Boolean).join("\n") || undefined,
  };
}

export async function OPTIONS(request: Request) {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders(request) });
}

export async function GET() {
  return NextResponse.json({ ok: true, source: "Referral" });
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

  const enriched = enrichReferralPayload(rawBody, unwrapped);
  const result = await ingestNormalizedLead(supabase, enriched, url, {
    forcedSource: "Referral",
    request,
  });

  return NextResponse.json(result.body, {
    status: result.statusCode,
    headers,
  });
}
