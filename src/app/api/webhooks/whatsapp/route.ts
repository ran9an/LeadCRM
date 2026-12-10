import { NextResponse } from "next/server";
import {
  createServiceSupabase,
  enrichMetaAdById,
  ingestNormalizedLead,
  readMetaConfig,
  unwrapVendorPayload,
  verifyWebhookAuth,
  type IncomingLeadPayload,
} from "@/lib/crm/ingest-lead";

interface CtwaContext {
  sourceId?: string; // Meta Ad ID
  sourceUrl?: string;
  sourceType?: string;
  title?: string;
  body?: string;
  description?: string;
  conversionSource?: string;
  ctwaClid?: string;
}

interface OpenWaMessage {
  id?: string;
  from?: string;
  chatId?: string;
  fromMe?: boolean;
  isGroupMsg?: boolean;
  body?: string;
  text?: string | { body?: string };
  pushname?: string;
  sender?: {
    id?: string;
    name?: string;
    pushname?: string;
    verifiedName?: string;
    formattedName?: string;
  };
  ctwaContext?: CtwaContext;
  referral?: CtwaContext;
  _data?: {
    notifyName?: string;
    ctwaContext?: CtwaContext;
  };
}

interface WhatsAppWebhookBody {
  object?: string;
  event?: string;
  data?: OpenWaMessage;
  entry?: Array<{
    changes?: Array<{
      value?: {
        contacts?: Array<{
          profile?: { name?: string };
          wa_id?: string;
        }>;
        messages?: Array<{
          from?: string;
          text?: { body?: string };
          type?: string;
          referral?: {
            source_id?: string;
            source_url?: string;
            source_type?: string;
            headline?: string;
            body?: string;
            ctwa_clid?: string;
          };
        }>;
      };
    }>;
  }>;
  [key: string]: unknown;
}

function cleanWaPhone(rawJidOrPhone?: string): string {
  if (!rawJidOrPhone) return "";
  return rawJidOrPhone.replace(/@.+$/, "").trim();
}

function extractOpenWaMessage(
  raw: WhatsAppWebhookBody,
): OpenWaMessage | null {
  if (raw.data && typeof raw.data === "object") {
    return raw.data;
  }
  if (raw.from || raw.chatId || raw.ctwaContext || raw._data) {
    return raw as OpenWaMessage;
  }
  return null;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  const supabase = createServiceSupabase();
  const metaCfg = await readMetaConfig(supabase);
  const expected =
    process.env.WHATSAPP_VERIFY_TOKEN ||
    metaCfg.verifyToken ||
    process.env.CRM_WEBHOOK_SECRET ||
    "";

  if (mode === "subscribe" && challenge && expected && token === expected) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json(
    { error: "WhatsApp webhook verification failed." },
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

  let raw: WhatsAppWebhookBody;
  try {
    raw = (await request.json()) as WhatsAppWebhookBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const url = new URL(request.url);

  // 1) Native Meta WhatsApp Business Cloud API payload
  if (raw.object === "whatsapp_business_account" && Array.isArray(raw.entry)) {
    const metaCfg = await readMetaConfig(supabase);
    const processed: Array<Record<string, unknown>> = [];
    for (const entry of raw.entry) {
      for (const change of entry.changes ?? []) {
        const val = change.value;
        const contacts = val?.contacts ?? [];
        const messages = val?.messages ?? [];
        if (messages.length === 0) continue;

        for (const msg of messages) {
          const senderPhone = msg.from || contacts[0]?.wa_id || "";
          const senderName =
            contacts.find((c) => c.wa_id === senderPhone)?.profile?.name ||
            contacts[0]?.profile?.name ||
            "WhatsApp Prospect";
          const textBody = msg.text?.body || `[${msg.type ?? "message"}]`;
          const adId = msg.referral?.source_id || "";
          const isCtwa = Boolean(adId || msg.referral?.ctwa_clid);
          const enriched =
            adId && metaCfg.pageAccessToken
              ? await enrichMetaAdById(adId, metaCfg.pageAccessToken)
              : null;

          const res = await ingestNormalizedLead(
            supabase,
            {
              name: senderName,
              phone: senderPhone,
              ad_id: adId || undefined,
              ad_name: enriched?.adName || msg.referral?.headline,
              adset_id: enriched?.adsetId,
              adset_name: enriched?.adsetName,
              campaign_id: enriched?.campaignId,
              campaign_name: enriched?.campaignName,
              placement: isCtwa ? "Meta CTWA (WhatsApp)" : "Direct WhatsApp",
              notes: [
                `WhatsApp message: ${textBody}`,
                enriched?.campaignId ? `Campaign ID: ${enriched.campaignId}` : "",
                adId ? `Ad ID: ${adId}` : "",
              ]
                .filter(Boolean)
                .join("\n"),
            },
            url,
            { forcedSource: isCtwa ? "Meta Ads" : "WhatsApp" },
          );
          processed.push(res.body);
        }
      }
    }
    return NextResponse.json({ ok: true, processed });
  }

  // 2) OpenWA Gateway / WATI / Interakt / Standard payload (requires webhook auth)
  const payload = unwrapVendorPayload(raw);
  const authorized = await verifyWebhookAuth(request, supabase, payload, url);
  if (!authorized) {
    return NextResponse.json(
      { error: "Unauthorized webhook secret." },
      { status: 401 },
    );
  }

  const openWaMsg = extractOpenWaMessage(raw);
  if (openWaMsg) {
    const rawJid = openWaMsg.from || openWaMsg.chatId || "";
    if (
      openWaMsg.fromMe ||
      openWaMsg.isGroupMsg ||
      rawJid.endsWith("@g.us") ||
      rawJid === "status@broadcast"
    ) {
      return NextResponse.json({
        ok: true,
        skipped: true,
        reason: "Ignored outgoing, group, or broadcast WhatsApp event.",
      });
    }

    const ctwa =
      openWaMsg.ctwaContext ||
      openWaMsg._data?.ctwaContext ||
      openWaMsg.referral;
    const adId = (ctwa?.sourceId || (payload.ad_id ?? "")).trim();
    const isCtwa = Boolean(
      adId || ctwa?.ctwaClid || ctwa?.conversionSource === "FB_Ads",
    );

    const metaCfg = isCtwa ? await readMetaConfig(supabase) : null;
    const enriched =
      adId && metaCfg?.pageAccessToken
        ? await enrichMetaAdById(adId, metaCfg.pageAccessToken)
        : null;

    const senderPhone =
      cleanWaPhone(openWaMsg.from || openWaMsg.chatId) || payload.phone || "";
    const senderName =
      openWaMsg.sender?.pushname ||
      openWaMsg.sender?.name ||
      openWaMsg.sender?.verifiedName ||
      openWaMsg.pushname ||
      openWaMsg._data?.notifyName ||
      payload.name ||
      "WhatsApp Prospect";

    const msgText =
      (typeof openWaMsg.body === "string" ? openWaMsg.body : "") ||
      (typeof openWaMsg.text === "string"
        ? openWaMsg.text
        : openWaMsg.text?.body ?? "") ||
      payload.notes ||
      "";

    const enrichedPayload: IncomingLeadPayload = {
      ...payload,
      name: senderName,
      phone: senderPhone,
      ad_id: adId || payload.ad_id,
      ad_name: enriched?.adName || ctwa?.title || payload.ad_name,
      adset_id: enriched?.adsetId || payload.adset_id,
      adset_name: enriched?.adsetName || payload.adset_name,
      campaign_id: enriched?.campaignId || payload.campaign_id,
      campaign_name: enriched?.campaignName || payload.campaign_name,
      campaign: enriched?.campaignName || ctwa?.title || payload.campaign,
      placement:
        payload.placement ||
        (isCtwa ? "Meta CTWA (WhatsApp)" : "Direct WhatsApp"),
      notes: [
        msgText ? `WhatsApp message: ${msgText}` : "",
        ctwa?.title ? `Ad Headline: ${ctwa.title}` : "",
        enriched?.campaignName ? `Campaign: ${enriched.campaignName}` : "",
        enriched?.campaignId || payload.campaign_id
          ? `Campaign ID: ${enriched?.campaignId || payload.campaign_id}`
          : "",
        adId ? `Ad ID: ${adId}` : "",
        ctwa?.sourceUrl ? `Ad Link: ${ctwa.sourceUrl}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
    };

    const res = await ingestNormalizedLead(supabase, enrichedPayload, url, {
      forcedSource: isCtwa ? "Meta Ads" : "WhatsApp",
    });
    return NextResponse.json(res.body, { status: res.statusCode });
  }

  // Direct test payload
  const res = await ingestNormalizedLead(supabase, payload, url, {
    forcedSource: payload.ad_id || payload.campaign_id ? "Meta Ads" : "WhatsApp",
  });
  return NextResponse.json(res.body, { status: res.statusCode });
}
