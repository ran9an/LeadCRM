import crypto from "node:crypto";
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { GENERAL_ENQUIRY_PROJECT, normalizePhoneDigits } from "@/data/crm-data";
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
  mediaUrl?: string;
  thumbnailUrl?: string;
}

interface OpenWaMessage {
  id?: string;
  from?: string;
  to?: string;
  chatId?: string;
  author?: string;
  fromMe?: boolean;
  isGroup?: boolean;
  isGroupMsg?: boolean;
  isStatusBroadcast?: boolean;
  isLidSender?: boolean;
  kind?: string;
  type?: string;
  direction?: string;
  senderPhone?: string | null;
  phone?: string | null;
  body?: string;
  text?: string | { body?: string };
  pushname?: string;
  pushName?: string;
  contact?: {
    id?: string;
    name?: string;
    pushName?: string;
    pushname?: string;
    number?: string;
  };
  sender?: {
    id?: string;
    name?: string;
    pushname?: string;
    pushName?: string;
    verifiedName?: string;
    formattedName?: string;
  };
  ctwaContext?: CtwaContext;
  referral?: CtwaContext;
  contextInfo?: {
    externalAdReply?: CtwaContext;
    conversionSource?: string;
  };
  metadata?: {
    ctwaContext?: CtwaContext;
    referral?: CtwaContext;
    externalAdReply?: CtwaContext;
  };
  _data?: {
    notifyName?: string;
    ctwaContext?: CtwaContext;
    referral?: CtwaContext;
    externalAdReply?: CtwaContext;
  };
}

interface WhatsAppWebhookBody {
  object?: string;
  event?: string;
  sessionId?: string;
  data?: OpenWaMessage;
  payload?: OpenWaMessage;
  entry?: Array<{
    changes?: Array<{
      field?: string;
      value?: {
        metadata?: {
          display_phone_number?: string;
          phone_number_id?: string;
        };
        contacts?: Array<{
          profile?: { name?: string };
          wa_id?: string;
        }>;
        messages?: Array<{
          from?: string;
          text?: { body?: string };
          button?: { text?: string };
          interactive?: {
            button_reply?: { title?: string };
            list_reply?: { title?: string };
          };
          image?: { caption?: string };
          video?: { caption?: string };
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

function verifyMetaCloudSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string,
): boolean {
  if (!appSecret || !signatureHeader) return true;
  if (!signatureHeader.startsWith("sha256=")) return false;
  const expected = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody)
    .digest("hex");
  const actual = signatureHeader.slice(7);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(actual));
}

const DEFAULT_OPENWA_BASE_URL = "https://openwa.alokadevelopers.com";

function cleanWaPhone(rawJidOrPhone?: string | null): string {
  if (!rawJidOrPhone) return "";
  return rawJidOrPhone.replace(/@.+$/, "").trim();
}

function pickDirectPhoneJid(msg: OpenWaMessage): string {
  const candidates = [
    msg.senderPhone,
    msg.phone,
    msg.author,
    msg.sender?.id,
    msg.contact?.id,
    msg.contact?.number ? `${msg.contact.number}@c.us` : null,
    msg.from,
    msg.chatId,
  ]
    .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    .map((v) => v.trim());

  const realJid = candidates.find(
    (c) => c.endsWith("@c.us") || c.endsWith("@s.whatsapp.net"),
  );
  if (realJid) return cleanWaPhone(realJid);

  const nonLid = candidates.find(
    (c) => !c.includes("@lid") && !c.includes("@g.us") && !c.includes("@broadcast"),
  );
  return nonLid ? cleanWaPhone(nonLid) : "";
}

function extractOpenWaMessage(
  raw: WhatsAppWebhookBody,
): OpenWaMessage | null {
  if (raw.data && typeof raw.data === "object") {
    return raw.data;
  }
  if (raw.payload && typeof raw.payload === "object") {
    return raw.payload;
  }
  if (raw.from || raw.chatId || raw.ctwaContext || raw._data) {
    return raw as OpenWaMessage;
  }
  return null;
}

interface ResolvedOpenWaContact {
  phone: string;
  name: string;
  transientFailure: boolean;
}

async function resolveOpenWaContact(
  lidOrChatId: string,
  sessionId: string,
): Promise<ResolvedOpenWaContact> {
  const apiKey = process.env.OPENWA_API_KEY?.trim();
  const baseUrl = (
    process.env.OPENWA_BASE_URL?.trim() || DEFAULT_OPENWA_BASE_URL
  ).replace(/\/+$/, "");

  if (!apiKey || !sessionId || !lidOrChatId) {
    return { phone: "", name: "", transientFailure: false };
  }

  const headers = { "X-Api-Key": apiKey };
  let resolvedPhone = "";
  let resolvedName = "";
  let transientFailure = false;

  try {
    const phoneRes = await fetch(
      `${baseUrl}/api/sessions/${encodeURIComponent(sessionId)}/contacts/${encodeURIComponent(lidOrChatId)}/phone`,
      { headers, cache: "no-store", signal: AbortSignal.timeout(4000) },
    );
    if (phoneRes.ok) {
      const pJson = (await phoneRes.json()) as { phone?: string | null };
      if (pJson.phone) resolvedPhone = String(pJson.phone).trim();
    } else if (phoneRes.status === 409 || phoneRes.status >= 500) {
      transientFailure = true;
    }
  } catch {
    transientFailure = true;
  }

  if (!resolvedPhone || !resolvedName) {
    try {
      const cRes = await fetch(
        `${baseUrl}/api/sessions/${encodeURIComponent(sessionId)}/contacts/${encodeURIComponent(lidOrChatId)}`,
        { headers, cache: "no-store", signal: AbortSignal.timeout(4000) },
      );
      if (cRes.ok) {
        const cJson = (await cRes.json()) as {
          id?: string;
          number?: string;
          name?: string;
          pushName?: string;
        };
        resolvedName = cJson.pushName || cJson.name || "";
        if (!resolvedPhone) {
          if (cJson.id && !cJson.id.includes("@lid")) {
            resolvedPhone = cleanWaPhone(cJson.id);
          } else if (cJson.number && cJson.number.length <= 14) {
            resolvedPhone = cJson.number;
          }
        }
      }
    } catch {
      // Optional contact metadata lookup
    }
  }

  return { phone: resolvedPhone, name: resolvedName, transientFailure };
}

async function isCustomerInitiatedChat(
  chatIdOrPhone: string,
  sessionId: string,
): Promise<boolean> {
  const apiKey = process.env.OPENWA_API_KEY?.trim();
  const baseUrl = (
    process.env.OPENWA_BASE_URL?.trim() || DEFAULT_OPENWA_BASE_URL
  ).replace(/\/+$/, "");
  if (!apiKey || !sessionId || !chatIdOrPhone) return true;

  const queryParam = chatIdOrPhone.includes("@")
    ? `chatId=${encodeURIComponent(chatIdOrPhone)}`
    : `from=${encodeURIComponent(chatIdOrPhone)}`;

  try {
    const res = await fetch(
      `${baseUrl}/api/sessions/${encodeURIComponent(sessionId)}/messages?${queryParam}&limit=25`,
      {
        headers: { "X-Api-Key": apiKey },
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      },
    );
    if (!res.ok) return true;
    const json = (await res.json()) as {
      messages?: Array<{
        direction?: string;
        fromMe?: boolean;
        timestamp?: number;
        body?: string;
      }>;
    };
    const msgs = [...(json.messages ?? [])].sort(
      (a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0),
    );
    for (const m of msgs) {
      const isOut = m.fromMe === true || m.direction === "outgoing";
      const isIn = !isOut;
      if (isIn) return true;
      const bodyLower = (m.body ?? "").toLowerCase();
      const isAutoGreeting =
        bodyLower.includes("welcome! please fill in the form") ||
        bodyLower.includes("please let us know how we can help");
      if (isOut && !isAutoGreeting) return false;
    }
    return true;
  } catch {
    return true;
  }
}

async function leadExistsByPhone10(
  supabase: SupabaseClient,
  phone: string,
): Promise<boolean> {
  const norm = normalizePhoneDigits(phone);
  if (norm.length < 10) return false;
  const { data } = await supabase
    .from("leads")
    .select("id")
    .eq("phone_normalized", norm)
    .limit(1);
  return Boolean(data && data.length > 0);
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

  const rawText = await request.text();
  let raw: WhatsAppWebhookBody;
  try {
    raw = JSON.parse(rawText) as WhatsAppWebhookBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const url = new URL(request.url);

  // 1) Native Meta WhatsApp Business Cloud API / Coexistence payload
  if (raw.object === "whatsapp_business_account" && Array.isArray(raw.entry)) {
    const metaCfg = await readMetaConfig(supabase);
    if (
      !verifyMetaCloudSignature(
        rawText,
        request.headers.get("x-hub-signature-256"),
        metaCfg.appSecret ?? "",
      )
    ) {
      return NextResponse.json(
        { error: "Invalid X-Hub-Signature-256 from Meta." },
        { status: 401 },
      );
    }

    const sessionId =
      process.env.OPENWA_SESSION_ID?.trim() ||
      "e571bb8d-adb8-4c26-b350-0ee3032223e9";
    const processed: Array<Record<string, unknown>> = [];

    for (const entry of raw.entry) {
      for (const change of entry.changes ?? []) {
        // Ignore Coexistence smb_message_echoes, statuses, and non-message events
        if (change.field && change.field !== "messages") continue;

        const val = change.value;
        const bizPhoneDigits = (
          val?.metadata?.display_phone_number ?? ""
        ).replace(/[^0-9]/g, "");
        const contacts = val?.contacts ?? [];
        const messages = val?.messages ?? [];
        if (messages.length === 0) continue;

        for (const msg of messages) {
          const senderPhone = (msg.from || contacts[0]?.wa_id || "").trim();
          const senderDigits = senderPhone.replace(/[^0-9]/g, "");
          if (!senderDigits || (bizPhoneDigits && senderDigits === bizPhoneDigits)) {
            continue;
          }

          const senderName =
            contacts.find((c) => c.wa_id === senderPhone)?.profile?.name ||
            contacts[0]?.profile?.name ||
            "WhatsApp Prospect";
          const textBody =
            msg.text?.body ||
            msg.button?.text ||
            msg.interactive?.button_reply?.title ||
            msg.interactive?.list_reply?.title ||
            msg.image?.caption ||
            msg.video?.caption ||
            `[${msg.type ?? "message"}]`;
          const adId = (msg.referral?.source_id || "").trim();
          const isCtwa = Boolean(
            adId ||
              msg.referral?.ctwa_clid ||
              msg.referral?.source_type === "ad",
          );

          if (msg.type === "unsupported" && !isCtwa && !msg.text?.body) {
            continue;
          }

          if (!isCtwa) {
            const customerInitiated = await isCustomerInitiatedChat(
              senderDigits,
              sessionId,
            );
            if (!customerInitiated) {
              const exists = await leadExistsByPhone10(supabase, senderDigits);
              if (!exists) {
                processed.push({
                  skipped: true,
                  reason: "Ignored outbound/cold-outreach reply.",
                });
                continue;
              }
            }
          }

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
              ad_headline: msg.referral?.headline,
              ad_body: msg.referral?.body,
              adset_id: enriched?.adsetId,
              adset_name: enriched?.adsetName,
              campaign_id: enriched?.campaignId,
              campaign_name: enriched?.campaignName,
              campaign: enriched?.campaignName || msg.referral?.headline,
              placement: isCtwa ? "Meta CTWA (WhatsApp)" : "Direct WhatsApp",
              referrer: msg.referral?.source_url,
              ctwa_clid: msg.referral?.ctwa_clid || undefined,
              notes: [
                `WhatsApp message: ${textBody}`,
                msg.referral?.headline
                  ? `Ad Headline: ${msg.referral.headline}`
                  : "",
                msg.referral?.body ? `Ad Text: ${msg.referral.body}` : "",
                enriched?.campaignName
                  ? `Campaign: ${enriched.campaignName}`
                  : "",
                enriched?.campaignId
                  ? `Campaign ID: ${enriched.campaignId}`
                  : "",
                adId ? `Ad ID: ${adId}` : "",
                msg.referral?.source_url
                  ? `Ad Link: ${msg.referral.source_url}`
                  : "",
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

  const eventName = typeof raw.event === "string" ? raw.event.trim() : "";
  if (
    eventName &&
    !["message.received", "message", "onMessage"].includes(eventName)
  ) {
    return NextResponse.json({
      ok: true,
      skipped: true,
      reason: `Ignored non-inbound OpenWA event (${eventName}).`,
    });
  }

  const openWaMsg = extractOpenWaMessage(raw);
  if (openWaMsg) {
    const rawJid = (openWaMsg.from || openWaMsg.chatId || "").trim();
    if (
      openWaMsg.fromMe ||
      openWaMsg.direction === "outgoing" ||
      openWaMsg.isGroup ||
      openWaMsg.isGroupMsg ||
      openWaMsg.isStatusBroadcast ||
      (openWaMsg.kind && openWaMsg.kind !== "individual") ||
      rawJid.endsWith("@g.us") ||
      rawJid.endsWith("@broadcast") ||
      rawJid.endsWith("@newsletter") ||
      rawJid === "status@broadcast"
    ) {
      return NextResponse.json({
        ok: true,
        skipped: true,
        reason: "Ignored outgoing, group, or broadcast WhatsApp event.",
      });
    }

    const sessionId =
      (typeof raw.sessionId === "string" && raw.sessionId) ||
      process.env.OPENWA_SESSION_ID?.trim() ||
      "e571bb8d-adb8-4c26-b350-0ee3032223e9";

    let senderPhone = pickDirectPhoneJid(openWaMsg) || payload.phone || "";
    let resolvedContactName = "";

    const needsLidLookup =
      !senderPhone &&
      Boolean(
        rawJid.endsWith("@lid") || openWaMsg.isLidSender,
      );

    if (needsLidLookup) {
      const lidTarget = openWaMsg.from || openWaMsg.chatId || rawJid;
      const resolved = await resolveOpenWaContact(lidTarget, sessionId);
      resolvedContactName = resolved.name;
      if (resolved.phone) {
        senderPhone = resolved.phone;
      } else if (resolved.transientFailure) {
        // Ask OpenWA retry queue to try again once WhatsApp Web page reload finishes
        return NextResponse.json(
          { error: "OpenWA session busy resolving @lid; retry queued." },
          { status: 503 },
        );
      } else {
        await supabase.from("webhook_events").insert({
          source: "WhatsApp",
          lead_name:
            openWaMsg.contact?.pushName ||
            openWaMsg.sender?.pushname ||
            "Unresolved WhatsApp Contact",
          phone: lidTarget,
          project: GENERAL_ENQUIRY_PROJECT,
          status: "error",
          message: `Skipped @lid sender (${lidTarget}) because no MSISDN phone mapping exists yet.`,
        });
        return NextResponse.json({
          ok: true,
          skipped: true,
          reason: `Unresolved @lid contact ${lidTarget}.`,
        });
      }
    }

    const ctwa =
      openWaMsg.ctwaContext ||
      openWaMsg.referral ||
      openWaMsg.contextInfo?.externalAdReply ||
      openWaMsg.metadata?.ctwaContext ||
      openWaMsg.metadata?.referral ||
      openWaMsg.metadata?.externalAdReply ||
      openWaMsg._data?.ctwaContext ||
      openWaMsg._data?.referral ||
      openWaMsg._data?.externalAdReply;

    const adId = (ctwa?.sourceId || (payload.ad_id ?? "")).trim();
    const isCtwa = Boolean(
      adId ||
        ctwa?.ctwaClid ||
        ctwa?.conversionSource?.toLowerCase().includes("fb_ad"),
    );

    const chatJid = openWaMsg.chatId || rawJid;
    const msgText =
      (typeof openWaMsg.body === "string" ? openWaMsg.body : "") ||
      (typeof openWaMsg.text === "string"
        ? openWaMsg.text
        : openWaMsg.text?.body ?? "") ||
      payload.notes ||
      "";
    const msgType = (openWaMsg.type ?? "").toLowerCase();
    const isHandshake = !msgText.trim() && (!msgType || msgType === "unknown");

    // Do not auto-create unsolicited leads from bulk cold-outreach replies unless already in CRM
    if (!isCtwa && senderPhone && chatJid) {
      const customerInitiated = await isCustomerInitiatedChat(chatJid, sessionId);
      if (!customerInitiated) {
        const exists = await leadExistsByPhone10(supabase, senderPhone);
        if (!exists) {
          return NextResponse.json({
            ok: true,
            skipped: true,
            reason:
              "Ignored outbound/cold-outreach reply for non-CRM contact.",
          });
        }
      }
    }

    const metaCfg = isCtwa ? await readMetaConfig(supabase) : null;
    const enriched =
      adId && metaCfg?.pageAccessToken
        ? await enrichMetaAdById(adId, metaCfg.pageAccessToken)
        : null;

    const senderName =
      openWaMsg.contact?.pushName ||
      openWaMsg.contact?.name ||
      resolvedContactName ||
      openWaMsg.sender?.pushName ||
      openWaMsg.sender?.pushname ||
      openWaMsg.sender?.name ||
      openWaMsg.sender?.verifiedName ||
      openWaMsg.pushName ||
      openWaMsg.pushname ||
      openWaMsg._data?.notifyName ||
      payload.name ||
      "WhatsApp Prospect";

    const placement =
      payload.placement ||
      (isCtwa
        ? "Meta CTWA (WhatsApp)"
        : isHandshake
          ? "OpenWA Handshake"
          : "Direct WhatsApp (OpenWA)");

    const enrichedPayload: IncomingLeadPayload = {
      ...payload,
      name: senderName,
      phone: senderPhone,
      ad_id: adId || payload.ad_id,
      ad_name: enriched?.adName || ctwa?.title || payload.ad_name,
      ad_headline: ctwa?.title || payload.ad_headline,
      ad_body: ctwa?.body || ctwa?.description || payload.ad_body,
      adset_id: enriched?.adsetId || payload.adset_id,
      adset_name: enriched?.adsetName || payload.adset_name,
      campaign_id: enriched?.campaignId || payload.campaign_id,
      campaign_name: enriched?.campaignName || payload.campaign_name,
      campaign: enriched?.campaignName || ctwa?.title || payload.campaign,
      placement,
      referrer: ctwa?.sourceUrl || payload.referrer,
      ctwa_clid:
        ctwa?.ctwaClid ||
        (ctwa as { ctwa_clid?: string } | undefined)?.ctwa_clid ||
        payload.ctwa_clid,
      notes: [
        msgText
          ? `WhatsApp message: ${msgText}`
          : isHandshake
            ? "WhatsApp CTWA/Inbound handshake signal received (awaiting message)."
            : "",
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
