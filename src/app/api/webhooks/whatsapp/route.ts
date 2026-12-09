import { NextResponse } from "next/server";
import {
  createServiceSupabase,
  ingestNormalizedLead,
  readMetaConfig,
  unwrapVendorPayload,
  verifyWebhookAuth,
} from "@/lib/crm/ingest-lead";

interface WhatsAppCloudBody {
  object?: string;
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
        }>;
      };
    }>;
  }>;
  [key: string]: unknown;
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

  let raw: WhatsAppCloudBody;
  try {
    raw = (await request.json()) as WhatsAppCloudBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const url = new URL(request.url);

  // Native Meta WhatsApp Business Cloud API payload
  if (raw.object === "whatsapp_business_account" && Array.isArray(raw.entry)) {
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

          const res = await ingestNormalizedLead(
            supabase,
            {
              name: senderName,
              phone: senderPhone,
              source: "WhatsApp",
              notes: `WhatsApp message: ${textBody}`,
            },
            url,
            { forcedSource: "WhatsApp" },
          );
          processed.push(res.body);
        }
      }
    }
    return NextResponse.json({ ok: true, processed });
  }

  // Standard JSON payload (WATI / Interakt / AiSensy / Direct test)
  const payload = unwrapVendorPayload(raw);
  const authorized = await verifyWebhookAuth(request, supabase, payload, url);
  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized webhook secret." }, { status: 401 });
  }

  const res = await ingestNormalizedLead(supabase, payload, url, {
    forcedSource: "WhatsApp",
  });
  return NextResponse.json(res.body, { status: res.statusCode });
}
