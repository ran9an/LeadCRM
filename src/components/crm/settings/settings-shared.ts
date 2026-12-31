import type { ChipColor } from "@/components/base/badges/chip";
import type { LeadSource, MetaCapiEventLog, WebhookEvent } from "@/data/crm-data";

export const BASE_ORIGIN = "https://crm.alokadevelopers.com";

export const STATUS_COLOR: Record<WebhookEvent["status"], ChipColor> = {
  created: "lime",
  deduplicated: "orange",
  error: "rose",
};

export const CAPI_STATUS_COLOR: Record<MetaCapiEventLog["status"], ChipColor> = {
  sent: "lime",
  skipped: "neutral",
  failed: "rose",
};

export interface WebhookHealth {
  ok: boolean;
  serviceRoleConfigured: boolean;
  secretRequired: boolean;
  autoAssignEnabled: boolean;
  metaConfigured: boolean;
}

export interface MetaIntegrationState {
  appId?: string;
  appSecret?: string;
  verifyToken?: string;
  pageId?: string;
  pageName?: string;
  pageAccessToken?: string;
}

export const NATIVE_CHANNELS: {
  source: LeadSource;
  title: string;
  endpoint: string;
  mechanism: string;
}[] = [
  {
    source: "Website",
    title: "Website Forms",
    endpoint: `${BASE_ORIGIN}/api/webhooks/website`,
    mechanism: "Direct POST from Fluent Forms, WPForms, Elementor, Gravity Forms, or PHP",
  },
  {
    source: "Magicbricks",
    title: "Magicbricks",
    endpoint: `${BASE_ORIGIN}/api/webhooks/magicbricks`,
    mechanism: "Magicbricks Settings → Lead Distribution → JSON CRM Integration",
  },
  {
    source: "99acres",
    title: "99acres",
    endpoint: `${BASE_ORIGIN}/api/webhooks/99acres`,
    mechanism: "99acres CRM Push Webhook (JSON or Form-Encoded)",
  },
  {
    source: "Housing.com",
    title: "Housing.com",
    endpoint: `${BASE_ORIGIN}/api/webhooks/housing`,
    mechanism: "Housing.com Seller CRM Push Webhook",
  },
  {
    source: "Meta Ads",
    title: "Meta Lead Ads (FB & IG)",
    endpoint: `${BASE_ORIGIN}/api/webhooks/meta`,
    mechanism: "Native Meta Webhook + Graph API v21.0 (Zero third-party tools)",
  },
  {
    source: "Google Ads",
    title: "Google Ads Lead Form",
    endpoint: `${BASE_ORIGIN}/api/webhooks/google-ads`,
    mechanism: "Direct Google Ads Lead Form Webhook (user_column_data)",
  },
  {
    source: "WhatsApp",
    title: "WhatsApp Cloud API",
    endpoint: `${BASE_ORIGIN}/api/webhooks/whatsapp`,
    mechanism: "Native Meta WhatsApp Cloud API Webhook",
  },
  {
    source: "Social Media",
    title: "Social Media (Comments & DMs)",
    endpoint: `${BASE_ORIGIN}/api/webhooks/social`,
    mechanism: "JSON or Form POST from IG/FB/YouTube/LinkedIn comment & DM automations",
  },
  {
    source: "Referral",
    title: "Referral & Channel Partners",
    endpoint: `${BASE_ORIGIN}/api/webhooks/referral`,
    mechanism: "Direct POST from referral forms, broker portals, or partner tools",
  },
];

export const UTM_HEAD_SNIPPET = `<script>
(function () {
  var p = new URLSearchParams(window.location.search);
  var cookie = function (name) {
    var m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    return m ? decodeURIComponent(m[1]) : "";
  };
  var fbclid = p.get("fbclid") || "";
  var fbc = cookie("_fbc") || (fbclid ? "fb.1." + Date.now() + "." + fbclid : "");
  var fbp = cookie("_fbp") || "";
  var eventId = "evt_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
  window.alokaEventId = eventId;
  var map = {
    utm_source: p.get("utm_source") || "",
    utm_medium: p.get("utm_medium") || "",
    utm_campaign: p.get("utm_campaign") || "",
    utm_content: p.get("utm_content") || "",
    utm_term: p.get("utm_term") || "",
    gclid: p.get("gclid") || "",
    fbclid: fbclid,
    fbc: fbc,
    fbp: fbp,
    event_source_url: window.location.href,
    event_id: eventId
  };
  Object.keys(map).forEach(function (k) {
    if (!map[k]) return;
    document.querySelectorAll('input[name="' + k + '"]').forEach(function (el) { el.value = map[k]; });
  });
  // When firing the browser Pixel Lead on thank-you / form submit, pass the same eventID for deduplication:
  // if (typeof window.fbq === "function") fbq("track", "Lead", {}, { eventID: window.alokaEventId });
})();
</script>`;

export const PHP_WEBSITE_SNIPPET = `<?php
// Put inside your form handler on alokadevelopers.com or greencounty.alokadevelopers.com
$visitorIp = trim(explode(",", $_SERVER["HTTP_CF_CONNECTING_IP"] ?? $_SERVER["HTTP_X_FORWARDED_FOR"] ?? $_SERVER["REMOTE_ADDR"] ?? "")[0]);
$payload = [
  "name"              => trim($_POST["name"] ?? ""),
  "phone"             => trim($_POST["phone"] ?? ""),
  "email"             => trim($_POST["email"] ?? ""),
  "city"              => trim($_POST["city"] ?? ""),
  "project"           => $_POST["project"] ?? "Aloka Green County", // or "Bhumika Panorama Enclave Phase I"
  "plotSize"          => $_POST["plot_size"] ?? "30×40 (1200 sq.ft)",
  "notes"             => trim($_POST["message"] ?? "Submitted via website inquiry form"),
  "utm_source"        => $_POST["utm_source"] ?? "",
  "utm_campaign"      => $_POST["utm_campaign"] ?? "",
  "gclid"             => $_POST["gclid"] ?? "",
  "fbc"               => $_POST["fbc"] ?? ($_COOKIE["_fbc"] ?? ""),
  "fbp"               => $_POST["fbp"] ?? ($_COOKIE["_fbp"] ?? ""),
  "event_source_url"  => $_POST["event_source_url"] ?? "",
  "event_id"          => $_POST["event_id"] ?? "",
  "client_ip_address" => $visitorIp,
  "client_user_agent" => $_SERVER["HTTP_USER_AGENT"] ?? ""
];

$ch = curl_init("https://crm.alokadevelopers.com/api/webhooks/website");
curl_setopt_array($ch, [
  CURLOPT_POST           => true,
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_TIMEOUT        => 8,
  CURLOPT_HTTPHEADER     => [
    "Content-Type: application/json",
    "x-webhook-secret: YOUR_CRM_WEBHOOK_SECRET"
  ],
  CURLOPT_POSTFIELDS     => json_encode($payload)
]);
curl_exec($ch);
curl_close($ch);`;

export function computeInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) ?? "AL").toUpperCase();
}
