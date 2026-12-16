import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { GENERAL_ENQUIRY_PROJECT } from "@/data/crm-data";
import {
  createServiceSupabase,
  enrichMetaAdById,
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

function isNonBuyerForm(formName: string): boolean {
  const lower = formName.toLowerCase();
  return (
    lower.includes("hiring") ||
    lower.includes("career") ||
    lower.includes("job") ||
    lower.includes("telecaller") ||
    lower.includes("presales")
  );
}

async function resolvePageTokenIfNeeded(
  token: string,
  targetPageId?: string,
): Promise<string> {
  try {
    const accountsUrl = `https://graph.facebook.com/v21.0/me/accounts?fields=id,access_token&access_token=${encodeURIComponent(token)}`;
    const res = await fetch(accountsUrl, { cache: "no-store" });
    if (!res.ok) return token;
    const json = (await res.json()) as {
      data?: Array<{ id?: string; access_token?: string }>;
    };
    const pages = json.data ?? [];
    if (pages.length === 0) return token;
    const matched = targetPageId
      ? pages.find((p) => p.id === targetPageId)
      : pages[0];
    return matched?.access_token || pages[0]?.access_token || token;
  } catch {
    return token;
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  const supabase = createServiceSupabase();
  const metaCfg = await readMetaConfig(supabase);
  const expectedToken =
    metaCfg.verifyToken || process.env.CRM_WEBHOOK_SECRET || "";

  if (
    mode === "subscribe" &&
    challenge &&
    expectedToken &&
    token === expectedToken
  ) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json(
    {
      error:
        "Meta webhook verification failed. Check hub.verify_token matches your CRM Verify Token.",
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

    const baseToken = metaCfg.pageAccessToken ?? "";
    const processed: Array<Record<string, unknown>> = [];

    for (const entry of parsed.entry) {
      const entryPageId = entry.id || metaCfg.pageId;
      for (const change of entry.changes ?? []) {
        if (change.field !== "leadgen" || !change.value?.leadgen_id) continue;
        const leadgenId = change.value.leadgen_id;

        if (!baseToken) {
          await supabase.from("webhook_events").insert({
            source: "Meta Ads",
            lead_name: `Meta Leadgen ${leadgenId}`,
            phone: "",
            project: GENERAL_ENQUIRY_PROJECT,
            status: "error",
            message:
              "Received Meta leadgen_id webhook, but Page Access Token is not configured in #sources.",
          });
          continue;
        }

        const effectiveToken = await resolvePageTokenIfNeeded(
          baseToken,
          change.value.page_id || entryPageId,
        );

        const graphUrl = `https://graph.facebook.com/v21.0/${encodeURIComponent(leadgenId)}?fields=field_data,created_time,ad_id,ad_name,adset_id,adset_name,campaign_id,campaign_name,form_id,platform&access_token=${encodeURIComponent(effectiveToken)}`;
        const graphRes = await fetch(graphUrl, { cache: "no-store" });
        const graphJson = (await graphRes.json()) as Record<string, unknown> & {
          error?: { message?: string };
        };

        if (!graphRes.ok) {
          await supabase.from("webhook_events").insert({
            source: "Meta Ads",
            lead_name: `Meta Leadgen ${leadgenId}`,
            phone: "",
            project: GENERAL_ENQUIRY_PROJECT,
            status: "error",
            message:
              graphJson.error?.message ||
              `Meta Graph API error HTTP ${graphRes.status}`,
          });
          continue;
        }

        let formName =
          typeof graphJson.form_name === "string" ? graphJson.form_name : "";
        const formId =
          (typeof graphJson.form_id === "string" && graphJson.form_id) ||
          change.value.form_id ||
          "";
        if (!formName && formId) {
          try {
            const formRes = await fetch(
              `https://graph.facebook.com/v21.0/${encodeURIComponent(formId)}?fields=name&access_token=${encodeURIComponent(effectiveToken)}`,
              { cache: "no-store" },
            );
            if (formRes.ok) {
              const formJson = (await formRes.json()) as { name?: string };
              if (formJson.name) formName = formJson.name;
            }
          } catch {
            // Keep formName empty if lookup fails
          }
        }

        if (formName && isNonBuyerForm(formName)) {
          await supabase.from("webhook_events").insert({
            source: "Meta Ads",
            lead_name: `Skipped (${formName})`,
            phone: "",
            project: "Non-Property Form",
            status: "deduplicated",
            message: `Ignored non-buyer hiring/recruitment Meta form "${formName}" (${leadgenId}).`,
          });
          processed.push({ leadgenId, skipped: true, reason: formName });
          continue;
        }

        const adId =
          (typeof graphJson.ad_id === "string" && graphJson.ad_id) ||
          change.value.ad_id ||
          "";
        let campaignId =
          typeof graphJson.campaign_id === "string" ? graphJson.campaign_id : "";
        let campaignName =
          typeof graphJson.campaign_name === "string"
            ? graphJson.campaign_name
            : "";
        let adsetId =
          typeof graphJson.adset_id === "string" ? graphJson.adset_id : "";
        let adsetName =
          typeof graphJson.adset_name === "string" ? graphJson.adset_name : "";
        let adName =
          typeof graphJson.ad_name === "string" ? graphJson.ad_name : "";

        // Enrich from Ad node when campaign_id or campaign_name wasn't returned on leadgen node
        if (adId && (!campaignId || !campaignName)) {
          const enriched = await enrichMetaAdById(adId, effectiveToken);
          if (enriched) {
            campaignId = campaignId || enriched.campaignId || "";
            campaignName = campaignName || enriched.campaignName || "";
            adsetId = adsetId || enriched.adsetId || "";
            adsetName = adsetName || enriched.adsetName || "";
            adName = adName || enriched.adName || "";
          }
        }

        const rawPlatform =
          typeof graphJson.platform === "string"
            ? graphJson.platform.toLowerCase()
            : "";
        const placement =
          rawPlatform === "ig"
            ? "Instagram Lead Form"
            : rawPlatform === "fb"
              ? "Facebook Lead Form"
              : "Meta Lead Form";

        const payload = unwrapVendorPayload({
          ...graphJson,
          ...(formName ? { form_name: formName } : {}),
        });
        payload.campaign_id = campaignId || undefined;
        payload.campaign_name = campaignName || undefined;
        payload.adset_id = adsetId || undefined;
        payload.adset_name = adsetName || undefined;
        payload.ad_id = adId || undefined;
        payload.ad_name = adName || undefined;
        payload.form_id = formId || undefined;
        payload.form_name = formName || undefined;
        payload.placement = placement;
        payload.meta_leadgen_id = leadgenId;

        if (formName) {
          payload.campaign = [campaignName, formName].filter(Boolean).join(" ");
        }

        const adDetails = [
          formName ? `Form: ${formName}` : "",
          campaignName ? `Campaign: ${campaignName}` : "",
          campaignId ? `Campaign ID: ${campaignId}` : "",
          adName ? `Ad: ${adName}` : "",
          adId ? `Ad ID: ${adId}` : "",
          `Placement: ${placement}`,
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
    return NextResponse.json(
      { error: "Unauthorized webhook secret." },
      { status: 401 },
    );
  }

  const res = await ingestNormalizedLead(supabase, payload, url, {
    forcedSource: "Meta Ads",
  });
  return NextResponse.json(res.body, { status: res.statusCode });
}
