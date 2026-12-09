import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  createServiceSupabase,
  ingestNormalizedLead,
  readMetaConfig,
  unwrapVendorPayload,
  verifyWebhookAuth,
} from "@/lib/crm/ingest-lead";

interface MetaLeadgenValue {
  leadgen_id?: string;
  page_id?: string;
  form_id?: string;
  ad_id?: string;
}

interface MetaWebhookBody {
  object?: string;
  entry?: Array<{
    id?: string;
    changes?: Array<{
      field?: string;
      value?: MetaLeadgenValue;
    }>;
  }>;
  [key: string]: unknown;
}

function verifyMetaSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string,
): boolean {
  if (!appSecret) return true;
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) {
    return false;
  }
  const expected = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody)
    .digest("hex");
  const actual = signatureHeader.slice(7);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(actual));
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  const supabase = createServiceSupabase();
  const metaCfg = await readMetaConfig(supabase);
  const expectedToken = metaCfg.verifyToken || process.env.CRM_WEBHOOK_SECRET || "";

  if (mode === "subscribe" && challenge && expectedToken && token === expectedToken) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json(
    {
      error: "Meta webhook verification failed. Check hub.verify_token matches your CRM Verify Token.",
    },
    { status: 403 },
  );
}

export async function POST(request: Request) {
  const supabase = createServiceSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Server webhook requires SUPABASE_SERVICE_ROLE_KEY." },
      { status: 503 },
    );
  }

  const rawText = await request.text();
  let parsed: MetaWebhookBody;
  try {
    parsed = JSON.parse(rawText) as MetaWebhookBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const url = new URL(request.url);
  const metaCfg = await readMetaConfig(supabase);

  // Path A: Native Meta Lead Ads Webhook Push (object === "page", entry[].changes[].field === "leadgen")
  if (parsed.object === "page" && Array.isArray(parsed.entry)) {
    const sigOk = verifyMetaSignature(
      rawText,
      request.headers.get("x-hub-signature-256"),
      metaCfg.appSecret ?? "",
    );
    if (!sigOk) {
      return NextResponse.json(
        { error: "Invalid X-Hub-Signature-256 from Meta." },
        { status: 401 },
      );
    }

    const pageAccessToken = metaCfg.pageAccessToken;
    const processed: Array<Record<string, unknown>> = [];

    for (const entry of parsed.entry) {
      for (const change of entry.changes ?? []) {
        if (change.field !== "leadgen" || !change.value?.leadgen_id) continue;
        const leadgenId = change.value.leadgen_id;

        if (!pageAccessToken) {
          await supabase.from("webhook_events").insert({
            source: "Meta Ads",
            lead_name: `Meta Leadgen ${leadgenId}`,
            phone: "",
            project: "Aloka Green County",
            status: "error",
            message:
              "Received Meta leadgen_id webhook, but Page Access Token is not configured in #sources.",
          });
          continue;
        }

        const graphUrl = `https://graph.facebook.com/v21.0/${encodeURIComponent(leadgenId)}?fields=field_data,created_time,ad_name,adset_name,campaign_name,form_id,platform&access_token=${encodeURIComponent(pageAccessToken)}`;
        const graphRes = await fetch(graphUrl, { cache: "no-store" });
        const graphJson = (await graphRes.json()) as Record<string, unknown> & {
          error?: { message?: string };
        };

        if (!graphRes.ok) {
          await supabase.from("webhook_events").insert({
            source: "Meta Ads",
            lead_name: `Meta Leadgen ${leadgenId}`,
            phone: "",
            project: "Aloka Green County",
            status: "error",
            message:
              graphJson.error?.message ||
              `Meta Graph API error HTTP ${graphRes.status}`,
          });
          continue;
        }

        const payload = unwrapVendorPayload(graphJson);
        const adDetails = [
          typeof graphJson.campaign_name === "string"
            ? `Campaign: ${graphJson.campaign_name}`
            : "",
          typeof graphJson.adset_name === "string"
            ? `AdSet: ${graphJson.adset_name}`
            : "",
          typeof graphJson.ad_name === "string"
            ? `Ad: ${graphJson.ad_name}`
            : "",
          typeof graphJson.platform === "string"
            ? `Platform: ${graphJson.platform.toUpperCase()}`
            : "",
        ]
          .filter(Boolean)
          .join(" | ");

        if (adDetails) {
          payload.notes = [payload.notes, adDetails].filter(Boolean).join("\n");
        }

        const result = await ingestNormalizedLead(supabase, payload, url, {
          forcedSource: "Meta Ads",
        });
        processed.push({ leadgenId, ...result.body });
      }
    }

    return NextResponse.json({ ok: true, processed });
  }

  // Path B: Direct flat/test Meta payload (authenticated with secret or Admin bearer)
  const payload = unwrapVendorPayload(parsed);
  const authorized = await verifyWebhookAuth(request, supabase, payload, url);
  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized webhook secret." }, { status: 401 });
  }

  const res = await ingestNormalizedLead(supabase, payload, url, {
    forcedSource: "Meta Ads",
  });
  return NextResponse.json(res.body, { status: res.statusCode });
}
