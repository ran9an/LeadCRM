"use client";

import { useEffect, useMemo, useState } from "react";
import {
  RiCheckLine,
  RiCodeSSlashLine,
  RiErrorWarningLine,
  RiFileCopyLine,
  RiGlobalLine,
  RiLinksLine,
  RiMailLine,
  RiMegaphoneLine,
  RiRefreshLine,
  RiSendPlane2Line,
  RiShieldCheckLine,
  RiWhatsappLine,
} from "@remixicon/react";
import { Chip, type ChipColor } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Switch } from "@/components/base/switch/switch";
import { Tab, TabList, TabPanel, Tabs } from "@/components/base/tabs/tabs";
import { toast } from "@/components/base/toast/toast";
import {
  SOURCE_CONFIG,
  type Lead,
  type LeadSource,
  type WebhookEvent,
} from "@/data/crm-data";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const WEBHOOK_ENDPOINT = "https://crm.alokadevelopers.com/api/webhooks/leads";

const STATUS_COLOR: Record<WebhookEvent["status"], ChipColor> = {
  created: "lime",
  deduplicated: "orange",
  error: "rose",
};

interface WebhookHealth {
  ok: boolean;
  serviceRoleConfigured: boolean;
  secretRequired: boolean;
  autoAssignEnabled: boolean;
}

const TRACKED_CHANNELS: { source: LeadSource; mechanism: string; tag: string }[] = [
  { source: "Website", mechanism: "Direct PHP cURL / Form API", tag: "alokadevelopers.com + Green County" },
  { source: "Meta Ads", mechanism: "n8n Meta Leadgen Trigger", tag: "Facebook & Instagram" },
  { source: "Google Ads", mechanism: "Direct Webhook (user_column_data)", tag: "Lead Form Extensions" },
  { source: "Magicbricks", mechanism: "n8n Webhook / Email Parser", tag: "Property Portal" },
  { source: "99acres", mechanism: "n8n Webhook / Email Parser", tag: "Property Portal" },
  { source: "Housing.com", mechanism: "n8n Webhook / Email Parser", tag: "Property Portal" },
  { source: "WhatsApp", mechanism: "WATI / Interakt / Cloud API", tag: "WhatsApp Inquiries" },
];

const PHP_WEBSITE_SNIPPET = `<?php
// Put this inside your form handler (e.g. index.php / submit-lead.php) on alokadevelopers.com or greencounty.alokadevelopers.com
// NEVER expose CRM_WEBHOOK_SECRET in client-side HTML/JS.
$payload = [
  "name"     => trim($_POST["name"] ?? ""),
  "phone"    => trim($_POST["phone"] ?? ""),
  "email"    => trim($_POST["email"] ?? ""),
  "city"     => trim($_POST["city"] ?? ""),
  "source"   => "Website",
  "project"  => $_POST["project"] ?? "Aloka Green County", // or "Bhumika Panorama Enclave Phase I"
  "plotSize" => $_POST["plot_size"] ?? "30×40 (1200 sq.ft)",
  "notes"    => trim($_POST["message"] ?? "Submitted via website inquiry form")
];

$ch = curl_init("https://crm.alokadevelopers.com/api/webhooks/leads");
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
$response = curl_exec($ch);
curl_close($ch);`;

const N8N_META_WORKFLOW_SNIPPET = `{
  "name": "Aloka CRM — Meta Lead Ads to CRM",
  "nodes": [
    {
      "name": "Facebook Lead Ads Trigger",
      "type": "n8n-nodes-base.facebookLeadAdsTrigger",
      "parameters": { "page": "YOUR_ALOKA_PAGE_ID", "form": "ALL" }
    },
    {
      "name": "Send to Aloka CRM",
      "type": "n8n-nodes-base.httpRequest",
      "parameters": {
        "method": "POST",
        "url": "https://crm.alokadevelopers.com/api/webhooks/leads",
        "sendHeaders": true,
        "headerParameters": {
          "parameters": [
            { "name": "x-webhook-secret", "value": "YOUR_CRM_WEBHOOK_SECRET" }
          ]
        },
        "sendBody": true,
        "jsonBody": "={{ JSON.stringify({ name: $json.full_name || $json.name, phone: $json.phone_number, email: $json.email, city: $json.city, source: 'Meta Ads', campaign_name: $json.campaign_name || $json.adset_name, notes: 'Meta Form: ' + ($json.form_name || $json.ad_name || 'Lead Ad') }) }}"
      }
    }
  ]
}`;

const GOOGLE_ADS_PAYLOAD_SAMPLE = `{
  "lead_id": "g-ads-sample",
  "campaign_id": "Aloka Green County Search",
  "google_key": "YOUR_CRM_WEBHOOK_SECRET",
  "user_column_data": [
    { "column_id": "FULL_NAME", "string_value": "Prospect Name" },
    { "column_id": "PHONE_NUMBER", "string_value": "+91 98450 00000" },
    { "column_id": "EMAIL", "string_value": "prospect@example.com" },
    { "column_id": "CITY", "string_value": "Bengaluru" }
  ]
}`;

const PORTAL_N8N_SNIPPET = `{
  "name": "{{$json.leadName || $json.name}}",
  "phone": "{{$json.mobile || $json.phone}}",
  "email": "{{$json.email}}",
  "city": "{{$json.city || $json.locality}}",
  "source": "Magicbricks",
  "project": "{{$json.projectName || 'Aloka Green County'}}",
  "notes": "Portal inquiry ID: {{$json.inquiryId || 'email-parsed'}}"
}`;

const WHATSAPP_PAYLOAD_SAMPLE = `{
  "name": "{{contact.name}}",
  "phone": "{{contact.phone}}",
  "source": "WhatsApp",
  "project": "Aloka Green County",
  "notes": "First WhatsApp message: {{message.text}}"
}`;

export function LeadSourcesPanel({
  leads = [],
  events,
  autoAssignEnabled,
  onToggleAutoAssign,
  onRefresh,
}: {
  leads?: Lead[];
  events: WebhookEvent[];
  autoAssignEnabled: boolean;
  onToggleAutoAssign: (enabled: boolean) => Promise<void>;
  onRefresh: () => Promise<void>;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [testing, setTesting] = useState(false);
  const [togglingRouting, setTogglingRouting] = useState(false);
  const [health, setHealth] = useState<WebhookHealth | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/webhooks/leads")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: WebhookHealth | null) => {
        if (active && data) setHealth(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const channelMetrics = useMemo(() => {
    return TRACKED_CHANNELS.map((ch) => {
      const leadCount = leads.filter((l) => l.source === ch.source).length;
      const sourceEvents = events.filter(
        (e) => e.source.toLowerCase() === ch.source.toLowerCase(),
      );
      const lastEvent = sourceEvents[0] ?? null;
      return {
        ...ch,
        leadCount,
        eventCount: sourceEvents.length,
        lastEvent,
      };
    });
  }, [events, leads]);

  const copyText = async (id: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
      toast.success(`${label} copied`);
    } catch {
      toast.info(label, { description: value });
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  const handleToggleAutoAssign = async (enabled: boolean) => {
    setTogglingRouting(true);
    try {
      await onToggleAutoAssign(enabled);
      setHealth((prev) =>
        prev ? { ...prev, autoAssignEnabled: enabled } : prev,
      );
    } finally {
      setTogglingRouting(false);
    }
  };

  const handleSendTest = async () => {
    setTesting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      const res = await fetch("/api/webhooks/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: "Webhook Test Lead",
          phone: "+91 90000 12345",
          source: "Website",
          project: "Aloka Green County",
          notes: "Connectivity test from Lead Sources panel (safe to delete).",
        }),
      });
      const json = (await res.json()) as {
        status?: string;
        error?: string;
        leadId?: string;
        assignedTo?: string;
      };
      if (!res.ok) {
        toast.error("Webhook test failed", {
          description: json.error ?? `HTTP ${res.status}`,
        });
      } else {
        toast.success(`Webhook ${json.status ?? "ok"}`, {
          description: `Lead ${json.leadId ?? ""} logged (${json.assignedTo === "unassigned" ? "Unassigned Queue" : "Auto-Assigned"}).`,
        });
        await onRefresh();
      }
    } catch (err) {
      toast.error("Webhook test error", {
        description: err instanceof Error ? err.message : "Network error",
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Live Endpoint Health & Routing Controls */}
      <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-secondary-default p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-title-3-semibold text-text-primary">
                Live Lead Ingestion Webhook
              </h2>
              <Chip variant="bold" color={autoAssignEnabled ? "blue" : "neutral"}>
                {autoAssignEnabled ? "Round-Robin Auto-Assign" : "Unassigned Queue Default"}
              </Chip>
              {health && (
                <Chip variant="subtle" color={health.serviceRoleConfigured ? "lime" : "rose"}>
                  {health.serviceRoleConfigured
                    ? "Server Key Active"
                    : "Missing SUPABASE_SERVICE_ROLE_KEY"}
                </Chip>
              )}
              {health && (
                <Chip variant="subtle" color={health.secretRequired ? "lime" : "orange"}>
                  {health.secretRequired ? "Secret Protected" : "Open (Set CRM_WEBHOOK_SECRET)"}
                </Chip>
              )}
            </div>
            <p className="mt-1 text-caption-1-regular text-text-tertiary">
              Stream leads directly from websites, Meta/Google Ads, property portals, and WhatsApp. Matching 10-digit phone numbers automatically deduplicate into the existing lead timeline.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="small"
              leadingIcon={copiedId === "url" ? RiCheckLine : RiFileCopyLine}
              onClick={() => copyText("url", WEBHOOK_ENDPOINT, "Webhook URL")}
            >
              {copiedId === "url" ? "Copied URL" : "Copy Webhook URL"}
            </Button>
            <Button
              variant="primary"
              size="small"
              leadingIcon={RiSendPlane2Line}
              disabled={testing}
              onClick={handleSendTest}
            >
              {testing ? "Testing…" : "Test Endpoint"}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <RiLinksLine className="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden />
            <code dir="ltr" className="truncate text-caption-1-medium text-text-primary">
              POST {WEBHOOK_ENDPOINT}
            </code>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Switch
              aria-label="Toggle automatic round-robin assignment for incoming webhook leads"
              isSelected={autoAssignEnabled}
              isDisabled={togglingRouting}
              onChange={handleToggleAutoAssign}
            >
              Auto-assign incoming leads to active project reps
            </Switch>
          </div>
        </div>

        {health && !health.serviceRoleConfigured && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl border border-border-error-default bg-background-primary-default p-3.5 text-caption-1-regular text-text-error-primary"
          >
            <RiErrorWarningLine className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div>
              <p className="font-medium">
                Server env variable missing: SUPABASE_SERVICE_ROLE_KEY
              </p>
              <p className="text-text-secondary">
                Add <code dir="ltr">SUPABASE_SERVICE_ROLE_KEY</code> and <code dir="ltr">CRM_WEBHOOK_SECRET</code> in Vercel Project Settings → Environment Variables, then redeploy so external sources can ingest leads into Supabase.
              </p>
            </div>
          </div>
        )}

        {/* Per-Source Live Tracking Summary */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {channelMetrics.map((ch) => (
            <div
              key={ch.source}
              className="flex flex-col justify-between gap-2 rounded-2xl border border-separator-border bg-background-primary-default p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <Chip variant="subtle" color={SOURCE_CONFIG[ch.source]}>
                  {ch.source}
                </Chip>
                <span className="text-title-3-semibold text-text-primary tabular-nums">
                  {ch.leadCount}
                </span>
              </div>
              <div>
                <p className="text-caption-1-medium text-text-secondary">{ch.mechanism}</p>
                <p className="text-caption-1-regular text-text-tertiary">
                  {ch.lastEvent
                    ? `Last webhook: ${new Date(ch.lastEvent.createdAt).toLocaleDateString()} (${ch.lastEvent.status})`
                    : `${ch.tag} — waiting for live webhook`}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Step-by-Step Setup Playbooks */}
      <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-secondary-default p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-title-3-semibold text-text-primary">
              Step-by-Step Source Integration Playbook
            </h2>
            <p className="text-caption-1-regular text-text-tertiary">
              Choose a lead source below to copy the exact server snippet, Google Ads webhook format, or n8n workflow template. Full guide saved at <code dir="ltr">docs/LEAD_FLOW_SETUP_GUIDE.md</code>.
            </p>
          </div>
          <Chip variant="subtle" color="blue">
            <span className="inline-flex items-center gap-1">
              <RiShieldCheckLine className="size-3.5" aria-hidden />
              <span>10-Digit Deduplication Active</span>
            </span>
          </Chip>
        </div>

        <Tabs defaultSelectedKey="websites">
          <TabList aria-label="Lead source setup instructions">
            <Tab id="websites" icon={RiGlobalLine}>Websites (PHP / Forms)</Tab>
            <Tab id="meta" icon={RiMegaphoneLine}>Meta Lead Ads (n8n)</Tab>
            <Tab id="google" icon={RiCodeSSlashLine}>Google Ads Webhook</Tab>
            <Tab id="portals" icon={RiMailLine}>Magicbricks / 99acres / Housing</Tab>
            <Tab id="whatsapp" icon={RiWhatsappLine}>WhatsApp Business</Tab>
          </TabList>

          <TabPanel id="websites">
            <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-body-medium text-text-primary">
                    Connect alokadevelopers.com &amp; greencounty.alokadevelopers.com
                  </h3>
                  <p className="text-caption-1-regular text-text-tertiary">
                    Post server-side from your PHP form handler (keeps <code dir="ltr">x-webhook-secret</code> private on your Hostinger server).
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={copiedId === "php" ? RiCheckLine : RiFileCopyLine}
                  onClick={() => copyText("php", PHP_WEBSITE_SNIPPET, "PHP cURL snippet")}
                >
                  {copiedId === "php" ? "Copied" : "Copy PHP Snippet"}
                </Button>
              </div>
              <pre dir="ltr" className="overflow-x-auto rounded-xl border border-separator-border bg-background-secondary-default p-3 text-caption-1-regular text-text-secondary">
                {PHP_WEBSITE_SNIPPET}
              </pre>
            </div>
          </TabPanel>

          <TabPanel id="meta">
            <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-body-medium text-text-primary">
                    Connect Meta Lead Ads via n8n
                  </h3>
                  <p className="text-caption-1-regular text-text-tertiary">
                    1. Add a <strong>Facebook Lead Ads Trigger</strong> in n8n → 2. Connect an <strong>HTTP Request</strong> node posting to our webhook. Campaign names containing &ldquo;bhumika&rdquo; or &ldquo;panorama&rdquo; auto-map to Bhumika Panorama Enclave Phase I.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={copiedId === "n8n-meta" ? RiCheckLine : RiFileCopyLine}
                  onClick={() => copyText("n8n-meta", N8N_META_WORKFLOW_SNIPPET, "n8n Meta Workflow JSON")}
                >
                  {copiedId === "n8n-meta" ? "Copied" : "Copy n8n JSON"}
                </Button>
              </div>
              <pre dir="ltr" className="overflow-x-auto rounded-xl border border-separator-border bg-background-secondary-default p-3 text-caption-1-regular text-text-secondary">
                {N8N_META_WORKFLOW_SNIPPET}
              </pre>
            </div>
          </TabPanel>

          <TabPanel id="google">
            <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-body-medium text-text-primary">
                    Direct Google Ads Lead Form Webhook (No Middleware Needed)
                  </h3>
                  <p className="text-caption-1-regular text-text-tertiary">
                    In Google Ads → Assets → Lead Form → Webhook integration: paste URL <code dir="ltr">https://crm.alokadevelopers.com/api/webhooks/leads?source=Google+Ads</code> and set Key = your <code dir="ltr">CRM_WEBHOOK_SECRET</code>. Our endpoint unpacks Google&apos;s <code dir="ltr">user_column_data</code> automatically.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={copiedId === "google-ads" ? RiCheckLine : RiFileCopyLine}
                  onClick={() => copyText("google-ads", GOOGLE_ADS_PAYLOAD_SAMPLE, "Google Ads sample")}
                >
                  {copiedId === "google-ads" ? "Copied" : "Copy Sample JSON"}
                </Button>
              </div>
              <pre dir="ltr" className="overflow-x-auto rounded-xl border border-separator-border bg-background-secondary-default p-3 text-caption-1-regular text-text-secondary">
                {GOOGLE_ADS_PAYLOAD_SAMPLE}
              </pre>
            </div>
          </TabPanel>

          <TabPanel id="portals">
            <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-body-medium text-text-primary">
                    Connect Magicbricks, 99acres &amp; Housing.com
                  </h3>
                  <p className="text-caption-1-regular text-text-tertiary">
                    Option A: Configure CRM Push Webhook in your portal partner dashboard using <code dir="ltr">?source=Magicbricks</code> / <code dir="ltr">99acres</code> / <code dir="ltr">Housing.com</code>. Option B: Use n8n IMAP/Gmail Trigger watching portal alert emails, extract Name + Phone, and POST JSON below.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={copiedId === "portals-json" ? RiCheckLine : RiFileCopyLine}
                  onClick={() => copyText("portals-json", PORTAL_N8N_SNIPPET, "Portal payload JSON")}
                >
                  {copiedId === "portals-json" ? "Copied" : "Copy Portal JSON"}
                </Button>
              </div>
              <pre dir="ltr" className="overflow-x-auto rounded-xl border border-separator-border bg-background-secondary-default p-3 text-caption-1-regular text-text-secondary">
                {PORTAL_N8N_SNIPPET}
              </pre>
            </div>
          </TabPanel>

          <TabPanel id="whatsapp">
            <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-body-medium text-text-primary">
                    Connect WhatsApp Business (WATI / Interakt / AiSensy / Cloud API)
                  </h3>
                  <p className="text-caption-1-regular text-text-tertiary">
                    Trigger a webhook on &ldquo;New Contact Created&rdquo; or &ldquo;First Inbound Message&rdquo; with <code dir="ltr">source=&quot;WhatsApp&quot;</code> and <code dir="ltr">x-webhook-secret</code> header. Repeat chats merge cleanly into the lead&apos;s activity timeline.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={copiedId === "wa-json" ? RiCheckLine : RiFileCopyLine}
                  onClick={() => copyText("wa-json", WHATSAPP_PAYLOAD_SAMPLE, "WhatsApp payload JSON")}
                >
                  {copiedId === "wa-json" ? "Copied" : "Copy WhatsApp JSON"}
                </Button>
              </div>
              <pre dir="ltr" className="overflow-x-auto rounded-xl border border-separator-border bg-background-secondary-default p-3 text-caption-1-regular text-text-secondary">
                {WHATSAPP_PAYLOAD_SAMPLE}
              </pre>
            </div>
          </TabPanel>
        </Tabs>
      </section>

      {/* Recent Ingestion Event Log */}
      <section className="flex flex-col gap-3 rounded-3xl border border-border-button-default bg-background-secondary-default p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-title-3-semibold text-text-primary">
              Recent Webhook Ingestion Log
            </h2>
            <p className="text-caption-1-regular text-text-tertiary">
              Last 50 incoming requests received by <code dir="ltr">/api/webhooks/leads</code>.
            </p>
          </div>
          <Button
            variant="secondary"
            size="small"
            leadingIcon={RiRefreshLine}
            disabled={refreshing}
            onClick={handleRefresh}
          >
            {refreshing ? "Refreshing…" : "Refresh"}
          </Button>
        </div>

        {events.length === 0 ? (
          <div className="rounded-2xl border border-separator-border bg-background-primary-default p-6 text-center text-caption-1-regular text-text-tertiary">
            No webhook events recorded yet. Once a source sends a lead (or you click Test Endpoint), events appear here.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {events.map((evt) => (
              <div
                key={evt.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-separator-border bg-background-primary-default px-3.5 py-2.5"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <Chip variant="bold" color={STATUS_COLOR[evt.status]}>
                    {evt.status}
                  </Chip>
                  <span className="text-body-medium text-text-primary">
                    {evt.leadName || "(No Name)"}
                  </span>
                  <span dir="ltr" className="text-caption-1-regular text-text-tertiary">
                    {evt.phone}
                  </span>
                  <Chip variant="subtle" color="neutral">
                    {evt.source}
                  </Chip>
                  <span className="text-caption-1-regular text-text-secondary">
                    {evt.project}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-caption-1-regular text-text-tertiary">
                  <span className="max-w-xs truncate">{evt.message}</span>
                  <span className="tabular-nums">
                    {new Date(evt.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
