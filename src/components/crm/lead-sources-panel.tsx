"use client";

import { useEffect, useMemo, useState } from "react";
import {
  RiAddLine,
  RiCheckLine,
  RiDeleteBinLine,
  RiErrorWarningLine,
  RiFileCopyLine,
  RiGitBranchLine,
  RiLinksLine,
  RiRefreshLine,
  RiSave3Line,
  RiSendPlane2Line,
  RiShieldCheckLine,
} from "@remixicon/react";
import { Chip, type ChipColor } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Divider } from "@/components/base/divider/divider";
import { Input } from "@/components/base/input/input";
import { Select, SelectItem } from "@/components/base/select/select";
import { Switch } from "@/components/base/switch/switch";
import { Tab, TabList, TabPanel, Tabs } from "@/components/base/tabs/tabs";
import { toast } from "@/components/base/toast/toast";
import {
  GoogleAdsTabLogo,
  MetaTabLogo,
  SourceChip,
  SourceLogo,
  WebsiteTabLogo,
  WhatsAppTabLogo,
} from "@/components/crm/source-badge";
import {
  DEFAULT_META_CAPI_CONFIG,
  DEFAULT_PROJECT_NAMES,
  DEFAULT_PROJECT_ROUTING_CONFIG,
  GENERAL_ENQUIRY_PROJECT,
  type Lead,
  type LeadSource,
  type MetaCapiConfig,
  type MetaCapiEventLog,
  type PlotSizePref,
  type ProjectRoutingConfig,
  type ProjectRoutingMatchType,
  type ProjectRoutingRule,
  type WebhookEvent,
} from "@/data/crm-data";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const BASE_ORIGIN = "https://crm.alokadevelopers.com";

const STATUS_COLOR: Record<WebhookEvent["status"], ChipColor> = {
  created: "lime",
  deduplicated: "orange",
  error: "rose",
};

const CAPI_STATUS_COLOR: Record<MetaCapiEventLog["status"], ChipColor> = {
  sent: "lime",
  skipped: "neutral",
  failed: "rose",
};

interface WebhookHealth {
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

const NATIVE_CHANNELS: {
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
];

const UTM_HEAD_SNIPPET = `<script>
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

const PHP_WEBSITE_SNIPPET = `<?php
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

export function LeadSourcesPanel({
  leads = [],
  events,
  projectNames = DEFAULT_PROJECT_NAMES,
  autoAssignEnabled,
  metaConfig,
  metaCapiConfig = DEFAULT_META_CAPI_CONFIG,
  metaCapiEvents = [],
  projectRoutingConfig = DEFAULT_PROJECT_ROUTING_CONFIG,
  onSaveMetaConfig,
  onSaveMetaCapiConfig,
  onSaveProjectRoutingConfig,
  onReapplyProjectRouting,
  onToggleAutoAssign,
  onRefresh,
}: {
  leads?: Lead[];
  events: WebhookEvent[];
  projectNames?: string[];
  autoAssignEnabled: boolean;
  metaConfig?: MetaIntegrationState;
  metaCapiConfig?: MetaCapiConfig;
  metaCapiEvents?: MetaCapiEventLog[];
  projectRoutingConfig?: ProjectRoutingConfig;
  onSaveMetaConfig?: (next: MetaIntegrationState) => Promise<void>;
  onSaveMetaCapiConfig?: (next: MetaCapiConfig) => Promise<void>;
  onSaveProjectRoutingConfig?: (next: ProjectRoutingConfig) => Promise<void>;
  onReapplyProjectRouting?: (includeRecentAttributed?: boolean) => Promise<void>;
  onToggleAutoAssign: (enabled: boolean) => Promise<void>;
  onRefresh: () => Promise<void>;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [testingEndpoint, setTestingEndpoint] = useState<string | null>(null);
  const [togglingRouting, setTogglingRouting] = useState(false);
  const [health, setHealth] = useState<WebhookHealth | null>(null);

  // Native Meta configuration state
  const [appId, setAppId] = useState(metaConfig?.appId ?? "");
  const [appSecret, setAppSecret] = useState(metaConfig?.appSecret ?? "");
  const [verifyToken, setVerifyToken] = useState(
    metaConfig?.verifyToken ?? "aloka_meta_verify_2026",
  );
  const [pageId, setPageId] = useState(metaConfig?.pageId ?? "");
  const [pageName, setPageName] = useState(metaConfig?.pageName ?? "");
  const [pageAccessToken, setPageAccessToken] = useState(
    metaConfig?.pageAccessToken ?? "",
  );
  const [savingMeta, setSavingMeta] = useState(false);

  // Meta CAPI & Ads Quality Sync state
  const [capiDraft, setCapiDraft] = useState<MetaCapiConfig>(metaCapiConfig);
  const [savingCapi, setSavingCapi] = useState(false);
  const [testingCapi, setTestingCapi] = useState(false);

  // Project Segregation & Routing state
  const [routingDraft, setRoutingDraft] = useState<ProjectRoutingConfig>(
    projectRoutingConfig,
  );
  const [newRuleType, setNewRuleType] =
    useState<ProjectRoutingMatchType>("campaign_id");
  const [newRuleValue, setNewRuleValue] = useState("");
  const [newRuleLabel, setNewRuleLabel] = useState("");
  const [newRuleProject, setNewRuleProject] = useState(
    projectNames[0] ?? DEFAULT_PROJECT_NAMES[0],
  );
  const [newRulePlotSize, setNewRulePlotSize] = useState<string>("auto");
  const [savingRouting, setSavingRouting] = useState(false);
  const [reroutingLeads, setReroutingLeads] = useState(false);

  useEffect(() => {
    setCapiDraft(metaCapiConfig);
  }, [metaCapiConfig]);

  useEffect(() => {
    setRoutingDraft(projectRoutingConfig);
  }, [projectRoutingConfig]);

  const discoveredUnmappedCampaigns = useMemo(() => {
    const mappedKeys = new Set(
      routingDraft.rules.map(
        (r) => `${r.matchType}:${r.matchValue.trim().toLowerCase()}`,
      ),
    );
    const seen = new Map<
      string,
      {
        matchType: ProjectRoutingMatchType;
        matchValue: string;
        label: string;
        count: number;
      }
    >();
    for (const l of leads) {
      if (l.campaignId && !mappedKeys.has(`campaign_id:${l.campaignId.toLowerCase()}`)) {
        const key = `campaign_id:${l.campaignId}`;
        const prev = seen.get(key);
        seen.set(key, {
          matchType: "campaign_id",
          matchValue: l.campaignId,
          label: l.campaignName || l.adName || `Campaign ${l.campaignId}`,
          count: (prev?.count ?? 0) + 1,
        });
      }
      if (l.formId && !mappedKeys.has(`form_id:${l.formId.toLowerCase()}`)) {
        const key = `form_id:${l.formId}`;
        const prev = seen.get(key);
        seen.set(key, {
          matchType: "form_id",
          matchValue: l.formId,
          label: l.formName || `Form ${l.formId}`,
          count: (prev?.count ?? 0) + 1,
        });
      }
    }
    return Array.from(seen.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [leads, routingDraft.rules]);

  useEffect(() => {
    setAppId(metaConfig?.appId ?? "");
    setAppSecret(metaConfig?.appSecret ?? "");
    if (metaConfig?.verifyToken) setVerifyToken(metaConfig.verifyToken);
    setPageId(metaConfig?.pageId ?? "");
    setPageName(metaConfig?.pageName ?? "");
    setPageAccessToken(metaConfig?.pageAccessToken ?? "");
  }, [metaConfig]);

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
    return NATIVE_CHANNELS.map((ch) => {
      const leadCount = leads.filter((l) => l.source === ch.source).length;
      const sourceEvents = events.filter(
        (e) => e.source.toLowerCase() === ch.source.toLowerCase(),
      );
      return {
        ...ch,
        leadCount,
        lastEvent: sourceEvents[0] ?? null,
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

  const handleSaveMeta = async () => {
    if (!onSaveMetaConfig) return;
    setSavingMeta(true);
    try {
      await onSaveMetaConfig({
        appId,
        appSecret,
        verifyToken,
        pageId,
        pageName,
        pageAccessToken,
      });
      setHealth((prev) =>
        prev
          ? { ...prev, metaConfigured: Boolean(verifyToken.trim() && pageAccessToken.trim()) }
          : prev,
      );
    } finally {
      setSavingMeta(false);
    }
  };

  const handleSaveCapi = async () => {
    if (!onSaveMetaCapiConfig) return;
    setSavingCapi(true);
    try {
      await onSaveMetaCapiConfig(capiDraft);
    } finally {
      setSavingCapi(false);
    }
  };

  const handleSendTestCapi = async () => {
    setTestingCapi(true);
    try {
      if (onSaveMetaCapiConfig) {
        await onSaveMetaCapiConfig(capiDraft);
      }
      const supabase = getSupabaseBrowserClient();
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const res = await fetch("/api/meta/capi", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          isTest: true,
          eventName: "QualifiedLead",
          testEventCode: capiDraft.testEventCode?.trim() || undefined,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        results?: Array<{
          status?: string;
          datasetId?: string;
          fbtraceId?: string;
          errorMessage?: string;
        }>;
      };
      const first = json.results?.[0];
      if (!res.ok || !json.ok) {
        toast.error("Meta CAPI test failed", {
          description:
            first?.errorMessage || json.error || `HTTP ${res.status}`,
        });
      } else {
        toast.success("Meta CAPI event received", {
          description: `Dataset ${first?.datasetId ?? capiDraft.pixelId} accepted QualifiedLead (trace ${first?.fbtraceId ?? "ok"}).`,
        });
        await onRefresh();
      }
    } catch (err) {
      toast.error("Meta CAPI test error", {
        description: err instanceof Error ? err.message : "Network error",
      });
    } finally {
      setTestingCapi(false);
    }
  };

  const handleAddRoutingRule = () => {
    const matchValue = newRuleValue.trim();
    if (!matchValue || !newRuleProject.trim()) return;
    const nextRule: ProjectRoutingRule = {
      id: `rule-${Date.now()}`,
      matchType: newRuleType,
      matchValue,
      label: newRuleLabel.trim() || undefined,
      project: newRuleProject.trim(),
      plotSize:
        newRulePlotSize !== "auto"
          ? (newRulePlotSize as PlotSizePref)
          : undefined,
    };
    setRoutingDraft((prev) => ({
      ...prev,
      rules: [nextRule, ...prev.rules],
    }));
    setNewRuleValue("");
    setNewRuleLabel("");
    setNewRulePlotSize("auto");
  };

  const handleSaveProjectRouting = async () => {
    if (!onSaveProjectRoutingConfig) return;
    setSavingRouting(true);
    try {
      await onSaveProjectRoutingConfig(routingDraft);
    } finally {
      setSavingRouting(false);
    }
  };

  const handleReapplyRouting = async (includeRecentAttributed: boolean) => {
    if (!onReapplyProjectRouting) return;
    setReroutingLeads(true);
    try {
      if (onSaveProjectRoutingConfig) {
        await onSaveProjectRoutingConfig(routingDraft);
      }
      await onReapplyProjectRouting(includeRecentAttributed);
    } finally {
      setReroutingLeads(false);
    }
  };

  const handleSendTest = async (
    path: string = "/api/webhooks/website",
    sourceLabel: string = "Website",
  ) => {
    setTestingEndpoint(path);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      const res = await fetch(path, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: `${sourceLabel} Test Lead`,
          phone: "+91 90000 12345",
          source: sourceLabel,
          project: "Aloka Green County",
          notes: `Native ${sourceLabel} connectivity verification from #sources.`,
        }),
      });
      const json = (await res.json()) as {
        status?: string;
        error?: string;
        leadId?: string;
        assignedTo?: string;
      };
      if (!res.ok) {
        toast.error(`${sourceLabel} webhook test failed`, {
          description: json.error ?? `HTTP ${res.status}`,
        });
      } else {
        toast.success(`${sourceLabel} webhook ${json.status ?? "ok"}`, {
          description: `Lead ${json.leadId ?? ""} logged (${json.assignedTo === "unassigned" ? "Unassigned Queue" : "Auto-Assigned"}).`,
        });
        await onRefresh();
      }
    } catch (err) {
      toast.error("Webhook test error", {
        description: err instanceof Error ? err.message : "Network error",
      });
    } finally {
      setTestingEndpoint(null);
    }
  };

  const metaReady = Boolean(
    health?.metaConfigured || (verifyToken.trim() && pageAccessToken.trim()),
  );

  return (
    <div className="flex flex-col gap-5">
      {/* 1. Native Integration Status & Routing */}
      <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-secondary-default p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-title-3-semibold text-text-primary">
                Native CRM Lead Integrations (Direct — No Third-Party Tools)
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
              Every website, portal, ad network, and WhatsApp channel pushes straight into Aloka CRM&apos;s built-in endpoints with automatic 10-digit phone deduplication.
            </p>
          </div>

          <Button
            variant="primary"
            size="small"
            leadingIcon={RiSendPlane2Line}
            disabled={testingEndpoint !== null}
            onClick={() => handleSendTest("/api/webhooks/website", "Website")}
          >
            {testingEndpoint ? "Testing…" : "Test"}
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-3.5">
          <div className="flex items-center gap-2 text-caption-1-medium text-text-secondary">
            <RiShieldCheckLine className="size-4 shrink-0 text-accent-600" aria-hidden />
            <span>
              Incoming Lead Routing: {autoAssignEnabled ? "Auto-distribute across active project reps" : "Hold in Unassigned Queue for manual assignment"}
            </span>
          </div>
          <Switch
            aria-label="Toggle automatic round-robin assignment for incoming webhook leads"
            isSelected={autoAssignEnabled}
            isDisabled={togglingRouting}
            onChange={handleToggleAutoAssign}
          >
            Auto-assign incoming leads
          </Switch>
        </div>

        {health && !health.serviceRoleConfigured && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl border border-border-error-default bg-background-primary-default p-3.5 text-caption-1-regular text-text-error-primary"
          >
            <RiErrorWarningLine className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div>
              <p className="text-caption-1-semibold">
                Server env variable missing: SUPABASE_SERVICE_ROLE_KEY
              </p>
              <p className="text-text-secondary">
                Add <code dir="ltr">SUPABASE_SERVICE_ROLE_KEY</code> and <code dir="ltr">CRM_WEBHOOK_SECRET</code> to your <code dir="ltr">crm.alokadevelopers.com</code> Node.js Environment Variables and restart/redeploy so live webhooks can write into Supabase.
              </p>
            </div>
          </div>
        )}

        {/* Dedicated Per-Source Native Endpoint Cards */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {channelMetrics.map((ch) => (
            <div
              key={ch.source}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <SourceChip source={ch.source} />
                  {ch.source === "Meta Ads" && (
                    <Chip variant="subtle" color={metaReady ? "lime" : "orange"}>
                      {metaReady ? "Token Saved" : "Needs Setup"}
                    </Chip>
                  )}
                </div>
                <span className="text-title-3-semibold text-text-primary tabular-nums">
                  {ch.leadCount}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <p className="text-body-medium text-text-primary">{ch.title}</p>
                <p className="text-caption-1-regular text-text-tertiary">{ch.mechanism}</p>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-separator-border bg-background-secondary-default px-2.5 py-1.5">
                <code dir="ltr" className="min-w-0 flex-1 truncate text-caption-1-regular text-text-secondary">
                  {ch.endpoint}
                </code>
                <Button
                  variant="ghost"
                  size="small"
                  iconOnly
                  leadingIcon={copiedId === ch.source ? RiCheckLine : RiFileCopyLine}
                  aria-label={`Copy ${ch.title} webhook URL`}
                  onClick={() => copyText(ch.source, ch.endpoint, `${ch.title} URL`)}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Native Step-by-Step Setup Guides per Channel */}
      <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-secondary-default p-4 sm:p-5">
        <div>
          <h2 className="text-title-3-semibold text-text-primary">
            Native Integration Setup Guides (One by One)
          </h2>
          <p className="text-caption-1-regular text-text-tertiary">
            Follow each source tab below to connect directly—no external automation platform required. Reference copy saved in <code dir="ltr">docs/LEAD_FLOW_SETUP_GUIDE.md</code>.
          </p>
        </div>

        <Tabs defaultSelectedKey="website">
          <TabList aria-label="Native CRM integration setup guides">
            <Tab id="website" icon={WebsiteTabLogo}>Website Forms</Tab>
            <Tab id="portals">
              <span className="inline-flex items-center -space-x-1" aria-hidden>
                <SourceLogo source="Magicbricks" size="xs" />
                <SourceLogo source="99acres" size="xs" />
                <SourceLogo source="Housing.com" size="xs" />
              </span>
              <span>Magicbricks · 99acres · Housing</span>
            </Tab>
            <Tab id="meta" icon={MetaTabLogo}>Meta Ads</Tab>
            <Tab id="google" icon={GoogleAdsTabLogo}>Google Ads</Tab>
            <Tab id="whatsapp" icon={WhatsAppTabLogo}>WhatsApp / OpenWA</Tab>
            <Tab id="capi" icon={MetaTabLogo}>Meta CAPI</Tab>
            <Tab id="routing" icon={RiGitBranchLine}>Project Routing</Tab>
          </TabList>

          {/* Website Forms */}
          <TabPanel id="website">
            <div className="flex flex-col gap-4 rounded-2xl border border-separator-border bg-background-primary-default p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-body-medium text-text-primary">
                    <SourceLogo source="Website" size="md" />
                    <span>Connect alokadevelopers.com &amp; greencounty.alokadevelopers.com</span>
                  </h3>
                  <p className="text-caption-1-regular text-text-tertiary">
                    Supported natively for Fluent Forms, WPForms, Gravity Forms, Elementor Pro Webhooks, Contact Form 7, or custom PHP forms via <code dir="ltr">POST /api/webhooks/website</code>.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    size="small"
                    leadingIcon={copiedId === "web-url" ? RiCheckLine : RiFileCopyLine}
                    onClick={() =>
                      copyText(
                        "web-url",
                        `${BASE_ORIGIN}/api/webhooks/website?secret=YOUR_CRM_WEBHOOK_SECRET`,
                        "Website Webhook URL",
                      )
                    }
                  >
                    {copiedId === "web-url" ? "Copied" : "Copy URL"}
                  </Button>
                  <Button
                    variant="secondary"
                    size="small"
                    leadingIcon={copiedId === "php-web" ? RiCheckLine : RiFileCopyLine}
                    onClick={() => copyText("php-web", PHP_WEBSITE_SNIPPET, "PHP cURL snippet")}
                  >
                    {copiedId === "php-web" ? "Copied" : "Copy PHP"}
                  </Button>
                </div>
              </div>

              <ol className="list-inside list-decimal space-y-1.5 text-caption-1-regular text-text-secondary">
                <li>In WordPress (Elementor / WPForms / Fluent Forms / Gravity Forms), open <strong>Form Settings → Webhooks</strong> and select method <strong>POST</strong>, format <strong>JSON</strong> (or form-encoded).</li>
                <li>Paste <code dir="ltr">https://crm.alokadevelopers.com/api/webhooks/website</code> (append <code dir="ltr">?project=Aloka+Green+County</code> on Green County landing pages) and set header <code dir="ltr">x-webhook-secret</code>.</li>
                <li>Map fields <code dir="ltr">name</code>, <code dir="ltr">phone</code>, <code dir="ltr">email</code>, <code dir="ltr">city</code>, <code dir="ltr">project</code>, <code dir="ltr">message</code>.</li>
              </ol>

              <Divider />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-caption-1-semibold text-text-primary">
                    Optional: Google Ads / UTM Attribution Capture Snippet (&lt;head&gt;)
                  </h4>
                  <p className="text-caption-1-regular text-text-tertiary">
                    Paste in your site&apos;s <code dir="ltr">&lt;head&gt;</code> and add hidden inputs (<code dir="ltr">utm_source</code>, <code dir="ltr">utm_campaign</code>, <code dir="ltr">utm_term</code>, <code dir="ltr">utm_content</code>, <code dir="ltr">gclid</code>) to capture campaign details with every website enquiry.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={copiedId === "utm" ? RiCheckLine : RiFileCopyLine}
                  onClick={() => copyText("utm", UTM_HEAD_SNIPPET, "UTM <head> snippet")}
                >
                  {copiedId === "utm" ? "Copied" : "Copy UTM"}
                </Button>
              </div>
              <pre dir="ltr" className="overflow-x-auto rounded-xl border border-separator-border bg-background-secondary-default p-3 text-caption-1-regular text-text-secondary">
                {UTM_HEAD_SNIPPET}
              </pre>
            </div>
          </TabPanel>

          {/* Property Portals */}
          <TabPanel id="portals">
            <div className="flex flex-col gap-4 rounded-2xl border border-separator-border bg-background-primary-default p-4">
              <div>
                <h3 className="text-body-medium text-text-primary">
                  Connect Magicbricks, 99acres &amp; Housing.com Directly
                </h3>
                <p className="text-caption-1-regular text-text-tertiary">
                  Paste each portal&apos;s dedicated URL inside its CRM Lead Distribution settings—zero intermediary tools needed.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="flex flex-col gap-2 rounded-xl border border-separator-border bg-background-secondary-default p-3">
                  <SourceChip source="Magicbricks" className="self-start" />
                  <p className="text-caption-1-regular text-text-secondary">
                    1. Open Magicbricks CRM → <strong>Settings → Lead Distribution</strong>.<br />
                    2. Click <strong>Add a CRM integration</strong>.<br />
                    3. Paste URL below, choose format <strong>JSON</strong>, and Save.
                  </p>
                  <Button
                    variant="secondary"
                    size="small"
                    leadingIcon={copiedId === "mb-url" ? RiCheckLine : RiFileCopyLine}
                    onClick={() =>
                      copyText(
                        "mb-url",
                        `${BASE_ORIGIN}/api/webhooks/magicbricks?secret=YOUR_CRM_WEBHOOK_SECRET`,
                        "Magicbricks Webhook URL",
                      )
                    }
                  >
                    {copiedId === "mb-url" ? "Copied" : "Copy URL"}
                  </Button>
                </div>

                <div className="flex flex-col gap-2 rounded-xl border border-separator-border bg-background-secondary-default p-3">
                  <SourceChip source="99acres" className="self-start" />
                  <p className="text-caption-1-regular text-text-secondary">
                    1. Open My99acres / request CRM Push activation with your account manager.<br />
                    2. Set Method <strong>POST JSON</strong> (or GET callback).<br />
                    3. Paste the URL below and test one listing inquiry.
                  </p>
                  <Button
                    variant="secondary"
                    size="small"
                    leadingIcon={copiedId === "99-url" ? RiCheckLine : RiFileCopyLine}
                    onClick={() =>
                      copyText(
                        "99-url",
                        `${BASE_ORIGIN}/api/webhooks/99acres?secret=YOUR_CRM_WEBHOOK_SECRET`,
                        "99acres Webhook URL",
                      )
                    }
                  >
                    {copiedId === "99-url" ? "Copied" : "Copy URL"}
                  </Button>
                </div>

                <div className="flex flex-col gap-2 rounded-xl border border-separator-border bg-background-secondary-default p-3">
                  <SourceChip source="Housing.com" className="self-start" />
                  <p className="text-caption-1-regular text-text-secondary">
                    1. Share this dedicated URL with your Housing.com CRM integration team.<br />
                    2. Format <strong>JSON</strong> (name, phone, email, project).<br />
                    3. Leads appear instantly tagged as <strong>Housing.com</strong>.
                  </p>
                  <Button
                    variant="secondary"
                    size="small"
                    leadingIcon={copiedId === "hs-url" ? RiCheckLine : RiFileCopyLine}
                    onClick={() =>
                      copyText(
                        "hs-url",
                        `${BASE_ORIGIN}/api/webhooks/housing?secret=YOUR_CRM_WEBHOOK_SECRET`,
                        "Housing.com Webhook URL",
                      )
                    }
                  >
                    {copiedId === "hs-url" ? "Copied" : "Copy URL"}
                  </Button>
                </div>
              </div>
            </div>
          </TabPanel>

          {/* Meta Lead Ads Direct */}
          <TabPanel id="meta">
            <div className="flex flex-col gap-4 rounded-2xl border border-separator-border bg-background-primary-default p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-body-medium text-text-primary">
                    <SourceLogo source="Meta Ads" size="md" />
                    <span>Connect Facebook &amp; Instagram Lead Ads Natively via Meta Graph API</span>
                  </h3>
                  <p className="text-caption-1-regular text-text-tertiary">
                    Meta posts <code dir="ltr">leadgen_id</code> directly to <code dir="ltr">/api/webhooks/meta</code>; our server pulls the buyer&apos;s name, phone, email, and campaign from Meta Graph API automatically.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={copiedId === "meta-cb" ? RiCheckLine : RiFileCopyLine}
                  onClick={() =>
                    copyText("meta-cb", `${BASE_ORIGIN}/api/webhooks/meta`, "Meta Callback URL")
                  }
                >
                  {copiedId === "meta-cb" ? "Copied" : "Copy URL"}
                </Button>
              </div>

              <ol className="list-inside list-decimal space-y-1.5 text-caption-1-regular text-text-secondary">
                <li><strong>Parallel 2nd Meta App (keeps n8n untouched):</strong> In <strong>Meta for Developers</strong>, create a dedicated CRM Business App (leave your existing n8n app untouched), add product <strong>Webhooks</strong> (Page subscription → field <code dir="ltr">leadgen</code>), paste Callback URL <code dir="ltr">https://crm.alokadevelopers.com/api/webhooks/meta</code> and your Verify Token below.</li>
                <li>In <strong>Meta Business Suite → Settings → Apps</strong>, add your App ID to your Business Manager.</li>
                <li>In <strong>Meta Business Suite → Leads Access</strong>, grant your App permission to access your Page&apos;s leads (<code dir="ltr">leads_retrieval</code>, <code dir="ltr">pages_manage_metadata</code>, and <code dir="ltr">ads_read</code> for automatic campaign/ad attribution across FB &amp; IG placements).</li>
                <li>Save your credentials below, then send a test lead using Meta&apos;s <strong>Lead Ads Testing Tool</strong>.</li>
              </ol>

              <Divider />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Meta App ID"
                  placeholder="e.g. 1367180000006384"
                  value={appId}
                  onChange={setAppId}
                />
                <Input
                  label="Meta App Secret (for X-Hub-Signature-256 verification)"
                  type="password"
                  placeholder="Optional recommended secret"
                  value={appSecret}
                  onChange={setAppSecret}
                />
                <Input
                  label="Webhook Verify Token"
                  placeholder="Matches hub.verify_token in Meta App"
                  value={verifyToken}
                  onChange={setVerifyToken}
                />
                <Input
                  label="Connected Facebook Page Name / ID"
                  placeholder="e.g. Aloka Developers Official"
                  value={pageName}
                  onChange={setPageName}
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Long-Lived Page Access Token"
                    type="password"
                    placeholder="Paste Meta Page Access Token with leads_retrieval permission"
                    value={pageAccessToken}
                    onChange={setPageAccessToken}
                  />
                </div>
              </div>

              {onSaveMetaConfig && (
                <div className="flex justify-end">
                  <Button
                    variant="primary"
                    size="small"
                    leadingIcon={RiSave3Line}
                    disabled={savingMeta}
                    onClick={handleSaveMeta}
                  >
                    {savingMeta ? "Saving…" : "Save"}
                  </Button>
                </div>
              )}
            </div>
          </TabPanel>

          {/* Google Ads */}
          <TabPanel id="google">
            <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-body-medium text-text-primary">
                    <SourceLogo source="Google Ads" size="md" />
                    <span>Google Ads Lead Form Direct Webhook</span>
                  </h3>
                  <p className="text-caption-1-regular text-text-tertiary">
                    Paste directly into Google Ads → Campaigns → Assets → Lead Form → Webhook integration. Our server unpacks Google&apos;s <code dir="ltr">user_column_data</code> automatically.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={copiedId === "gads-url" ? RiCheckLine : RiFileCopyLine}
                  onClick={() =>
                    copyText(
                      "gads-url",
                      `${BASE_ORIGIN}/api/webhooks/google-ads`,
                      "Google Ads Webhook URL",
                    )
                  }
                >
                  {copiedId === "gads-url" ? "Copied" : "Copy URL"}
                </Button>
              </div>
              <ol className="list-inside list-decimal space-y-1.5 text-caption-1-regular text-text-secondary">
                <li><strong>Webhook URL:</strong> <code dir="ltr">https://crm.alokadevelopers.com/api/webhooks/google-ads</code></li>
                <li><strong>Key:</strong> Enter your <code dir="ltr">CRM_WEBHOOK_SECRET</code> (Google sends this automatically as <code dir="ltr">google_key</code>).</li>
                <li>Click <strong>Send test data</strong> in Google Ads and check the Ingestion Log below.</li>
              </ol>
            </div>
          </TabPanel>

          {/* WhatsApp Cloud API & Self-Hosted OpenWA (CTWA Attribution) */}
          <TabPanel id="whatsapp">
            <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-body-medium text-text-primary">
                    <SourceLogo source="WhatsApp" size="md" />
                    <span>OpenWA Gateway (CTWA Ads) &amp; WhatsApp Cloud API Webhook</span>
                  </h3>
                  <p className="text-caption-1-regular text-text-tertiary">
                    Forward inbound OpenWA messages (including Meta Click-to-WhatsApp <code dir="ltr">ctwaContext.sourceId</code>) or connect Meta WhatsApp Cloud API directly to <code dir="ltr">/api/webhooks/whatsapp</code>.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={copiedId === "wa-url" ? RiCheckLine : RiFileCopyLine}
                  onClick={() =>
                    copyText(
                      "wa-url",
                      `${BASE_ORIGIN}/api/webhooks/whatsapp?secret=YOUR_CRM_WEBHOOK_SECRET`,
                      "WhatsApp / OpenWA Webhook URL",
                    )
                  }
                >
                  {copiedId === "wa-url" ? "Copied" : "Copy URL"}
                </Button>
              </div>
              <ol className="list-inside list-decimal space-y-1.5 text-caption-1-regular text-text-secondary">
                <li><strong>OpenWA VPS Gateway (Click-to-WhatsApp Ads):</strong> Forward <code dir="ltr">onMessage</code> webhooks to <code dir="ltr">https://crm.alokadevelopers.com/api/webhooks/whatsapp</code> with header <code dir="ltr">x-webhook-secret</code> (or <code dir="ltr">?secret=...</code>). When OpenWA includes <code dir="ltr">ctwaContext.sourceId</code> (Meta <code dir="ltr">ad_id</code>), Aloka CRM resolves <code dir="ltr">campaign_id</code>, <code dir="ltr">campaign_name</code>, <code dir="ltr">adset_id</code>, and <code dir="ltr">ad_name</code> via Meta Graph API automatically and tags the lead <strong>Meta Ads</strong> (<code dir="ltr">Meta CTWA (WhatsApp)</code>).</li>
                <li><strong>WhatsApp Cloud API (optional):</strong> In Meta Developer App → <strong>WhatsApp → Configuration → Webhook</strong>, set Callback URL to <code dir="ltr">https://crm.alokadevelopers.com/api/webhooks/whatsapp</code>, Verify Token to match <code dir="ltr">CRM_WEBHOOK_SECRET</code> / Meta Verify Token, and subscribe to <strong>messages</strong>.</li>
                <li>Organic WhatsApp chats (no <code dir="ltr">ctwaContext</code> / <code dir="ltr">referral</code>) create or update leads tagged <strong>WhatsApp</strong> (<code dir="ltr">Direct WhatsApp</code>).</li>
              </ol>
            </div>
          </TabPanel>

          {/* Meta CAPI & Ads Manager Conversion Sync */}
          <TabPanel id="capi">
            <div className="flex flex-col gap-4 rounded-2xl border border-separator-border bg-background-primary-default p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="flex items-center gap-2 text-body-medium text-text-primary">
                    <SourceLogo source="Meta Ads" size="md" />
                    <span>Meta Conversions API (CAPI) &amp; Conversion Leads Sync</span>
                  </h3>
                  <p className="text-caption-1-regular text-text-tertiary">
                    Routes Qualified, Visit Scheduled, Visit Done, Booked (Purchase value in INR), and Not Interested signals back to Meta Dataset{" "}
                    <code dir="ltr">{capiDraft.pixelId || DEFAULT_META_CAPI_CONFIG.pixelId}</code> across Website, Instant Forms, and CTWA WhatsApp.
                  </p>
                </div>
                <Switch
                  isSelected={capiDraft.enabled}
                  onChange={(enabled) =>
                    setCapiDraft((prev) => ({ ...prev, enabled }))
                  }
                >
                  {capiDraft.enabled ? "CAPI Sync Active" : "CAPI Sync Paused"}
                </Switch>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Primary Meta Dataset / Pixel ID"
                  placeholder="1967459823851800"
                  value={capiDraft.pixelId}
                  onChange={(v) => setCapiDraft((prev) => ({ ...prev, pixelId: v }))}
                />
                <Input
                  label="Test Event Code (Events Manager)"
                  placeholder="Optional e.g. TEST12345 (clear for live only)"
                  value={capiDraft.testEventCode ?? ""}
                  onChange={(v) =>
                    setCapiDraft((prev) => ({ ...prev, testEventCode: v }))
                  }
                />
              </div>

              <Input
                label="CAPI / Dataset Access Token (optional override)"
                type="password"
                placeholder="Leave blank to reuse the connected Meta Page Access Token"
                value={capiDraft.capiAccessToken ?? ""}
                onChange={(v) =>
                  setCapiDraft((prev) => ({ ...prev, capiAccessToken: v }))
                }
              />

              <Divider />

              <div className="flex flex-col gap-2">
                <h4 className="text-caption-1-semibold text-text-secondary">
                  Pipeline Stage Triggers
                </h4>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <Switch
                    isSelected={capiDraft.stageToggles.sendLeadOnCapture}
                    onChange={(val) =>
                      setCapiDraft((prev) => ({
                        ...prev,
                        stageToggles: { ...prev.stageToggles, sendLeadOnCapture: val },
                      }))
                    }
                  >
                    Send Lead / LeadSubmitted on capture (Website &amp; CTWA only)
                  </Switch>
                  <Switch
                    isSelected={capiDraft.stageToggles.sendQualifiedOnHotOrQualified}
                    onChange={(val) =>
                      setCapiDraft((prev) => ({
                        ...prev,
                        stageToggles: {
                          ...prev.stageToggles,
                          sendQualifiedOnHotOrQualified: val,
                        },
                      }))
                    }
                  >
                    Send QualifiedLead (Stage = Qualified or Hot)
                  </Switch>
                  <Switch
                    isSelected={capiDraft.stageToggles.sendScheduleOnVisitScheduled}
                    onChange={(val) =>
                      setCapiDraft((prev) => ({
                        ...prev,
                        stageToggles: {
                          ...prev.stageToggles,
                          sendScheduleOnVisitScheduled: val,
                        },
                      }))
                    }
                  >
                    Send Schedule (Site Visit Scheduled)
                  </Switch>
                  <Switch
                    isSelected={capiDraft.stageToggles.sendVisitDone}
                    onChange={(val) =>
                      setCapiDraft((prev) => ({
                        ...prev,
                        stageToggles: { ...prev.stageToggles, sendVisitDone: val },
                      }))
                    }
                  >
                    Send SiteVisitDone (Site Visit Completed)
                  </Switch>
                  <Switch
                    isSelected={capiDraft.stageToggles.sendPurchaseOnBooked}
                    onChange={(val) =>
                      setCapiDraft((prev) => ({
                        ...prev,
                        stageToggles: {
                          ...prev.stageToggles,
                          sendPurchaseOnBooked: val,
                        },
                      }))
                    }
                  >
                    Send Purchase + INR Value (Stage = Booked)
                  </Switch>
                  <Switch
                    isSelected={capiDraft.stageToggles.sendDisqualifiedOnNotInterested}
                    onChange={(val) =>
                      setCapiDraft((prev) => ({
                        ...prev,
                        stageToggles: {
                          ...prev.stageToggles,
                          sendDisqualifiedOnNotInterested: val,
                        },
                      }))
                    }
                  >
                    Send DisqualifiedLead + Reason (Not Interested)
                  </Switch>
                </div>
              </div>

              <Divider />

              <div className="flex flex-col gap-2">
                <h4 className="text-caption-1-semibold text-text-secondary">
                  Base Plot Purchase Value (1200 sq.ft INR — scales up for larger plot sizes)
                </h4>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Aloka Green County Base Value (INR)"
                    type="number"
                    value={String(
                      capiDraft.projectValues["Aloka Green County"] ?? 3660000,
                    )}
                    onChange={(v) =>
                      setCapiDraft((prev) => ({
                        ...prev,
                        projectValues: {
                          ...prev.projectValues,
                          "Aloka Green County": Math.max(0, Number(v) || 0),
                        },
                      }))
                    }
                  />
                  <Input
                    label="Bhumika Panorama Enclave Phase I Base Value (INR)"
                    type="number"
                    value={String(
                      capiDraft.projectValues["Bhumika Panorama Enclave Phase I"] ??
                        4198000,
                    )}
                    onChange={(v) =>
                      setCapiDraft((prev) => ({
                        ...prev,
                        projectValues: {
                          ...prev.projectValues,
                          "Bhumika Panorama Enclave Phase I": Math.max(
                            0,
                            Number(v) || 0,
                          ),
                        },
                      }))
                    }
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  variant="primary"
                  size="small"
                  leadingIcon={RiSave3Line}
                  disabled={savingCapi}
                  onClick={handleSaveCapi}
                >
                  {savingCapi ? "Saving…" : "Save CAPI Settings"}
                </Button>
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={RiSendPlane2Line}
                  disabled={testingCapi}
                  onClick={handleSendTestCapi}
                >
                  {testingCapi ? "Sending…" : "Send Test QualifiedLead"}
                </Button>
              </div>

              <Divider />

              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-caption-1-semibold text-text-secondary">
                    Recent Meta CAPI Delivery Log ({metaCapiEvents.length})
                  </h4>
                  <span className="text-caption-1-regular text-text-tertiary">
                    Tracks sent, deduplicated-skipped, and failed calls
                  </span>
                </div>
                {metaCapiEvents.length === 0 ? (
                  <p className="rounded-xl border border-separator-border bg-background-secondary-default px-3 py-4 text-center text-caption-1-regular text-text-tertiary">
                    No Meta CAPI conversion events dispatched yet. Move a lead to Qualified, Scheduled, Visit Done, Booked, or Not Interested — or click Send Test QualifiedLead.
                  </p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {metaCapiEvents.slice(0, 15).map((ev) => (
                      <div
                        key={ev.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-separator-border bg-background-secondary-default px-3 py-2 text-caption-1-regular"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Chip
                            variant="subtle"
                            color={CAPI_STATUS_COLOR[ev.status]}
                          >
                            {ev.status}
                          </Chip>
                          <span className="text-caption-1-semibold text-text-primary">
                            {ev.eventName}
                          </span>
                          <span className="text-text-tertiary">
                            {ev.actionSource}
                          </span>
                          {ev.leadId && (
                            <code dir="ltr" className="text-text-secondary">
                              {ev.leadId}
                            </code>
                          )}
                        </div>
                        <div className="flex min-w-0 flex-wrap items-center gap-2 text-text-tertiary">
                          {ev.errorMessage && (
                            <span className="max-w-full truncate text-text-error-primary sm:max-w-xs">
                              {ev.errorMessage}
                            </span>
                          )}
                          {ev.fbtraceId && (
                            <code dir="ltr" className="text-text-tertiary">
                              {ev.fbtraceId.slice(0, 12)}
                            </code>
                          )}
                          <span>
                            {new Date(ev.createdAt).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </TabPanel>

          {/* Dynamic Project Segregation & Meta Ad Routing */}
          <TabPanel id="routing">
            <div className="flex flex-col gap-4 rounded-2xl border border-separator-border bg-background-primary-default p-4">
              <div>
                <h3 className="text-body-medium text-text-primary">
                  Dynamic Lead Project Segregation &amp; Meta Ad Routing
                </h3>
                <p className="text-caption-1-regular text-text-tertiary">
                  Segregates incoming leads automatically without hardcoding:{" "}
                  <strong>1)</strong> Explicit Form / Quiz Answer →{" "}
                  <strong>2)</strong> Campaign Structure (<code dir="ltr">Campaign | Project Code | Objective | Location | Date</code> using <code dir="ltr">AGC</code>, <code dir="ltr">BP1</code>, <code dir="ltr">BP2</code>) →{" "}
                  <strong>3)</strong> Exact Campaign / Ad / Form / Domain Rules below →{" "}
                  <strong>4)</strong> Ad copy &amp; message keywords → <strong>5)</strong> Fallback.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Select
                  label="Fallback when no project is detected"
                  selectedKey={routingDraft.fallbackMode}
                  onSelectionChange={(k) => {
                    if (k) {
                      setRoutingDraft((prev) => ({
                        ...prev,
                        fallbackMode: String(k) as ProjectRoutingConfig["fallbackMode"],
                      }));
                    }
                  }}
                >
                  <SelectItem key="general_enquiry" id="general_enquiry">
                    {GENERAL_ENQUIRY_PROJECT} (Recommended)
                  </SelectItem>
                  <SelectItem key="default_project" id="default_project">
                    Default to Selected Project
                  </SelectItem>
                </Select>

                {routingDraft.fallbackMode === "default_project" && (
                  <Select
                    label="Default Fallback Project"
                    selectedKey={routingDraft.fallbackProject}
                    onSelectionChange={(k) => {
                      if (k) {
                        setRoutingDraft((prev) => ({
                          ...prev,
                          fallbackProject: String(k),
                        }));
                      }
                    }}
                  >
                    {projectNames.map((p) => (
                      <SelectItem key={p} id={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </Select>
                )}
              </div>

              {discoveredUnmappedCampaigns.length > 0 && (
                <>
                  <Divider />
                  <div className="flex flex-col gap-2">
                    <h4 className="text-caption-1-semibold text-text-secondary">
                      Unmapped Meta Campaigns &amp; Forms Seen in Leads ({discoveredUnmappedCampaigns.length})
                    </h4>
                    <div className="flex flex-col gap-2">
                      {discoveredUnmappedCampaigns.map((item) => (
                        <div
                          key={`${item.matchType}:${item.matchValue}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-separator-border bg-background-secondary-default px-3 py-2 text-caption-1-regular"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-caption-1-semibold text-text-primary">
                              {item.label}
                            </p>
                            <p className="text-text-tertiary">
                              <code dir="ltr">{item.matchType}: {item.matchValue}</code> · {item.count} leads
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {projectNames.map((proj) => (
                              <Button
                                key={proj}
                                variant="secondary"
                                size="xs"
                                onClick={() =>
                                  setRoutingDraft((prev) => ({
                                    ...prev,
                                    rules: [
                                      {
                                        id: `rule-${Date.now()}-${item.matchValue.slice(-4)}`,
                                        matchType: item.matchType,
                                        matchValue: item.matchValue,
                                        label: item.label,
                                        project: proj,
                                      },
                                      ...prev.rules,
                                    ],
                                  }))
                                }
                              >
                                Map → {proj}
                              </Button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <Divider />

              <div className="flex flex-col gap-3">
                <h4 className="text-caption-1-semibold text-text-secondary">
                  Add Ad / Campaign / Form / Domain Routing Rule
                </h4>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  <Select
                    label="Match Field"
                    selectedKey={newRuleType}
                    onSelectionChange={(k) => {
                      if (k) setNewRuleType(String(k) as ProjectRoutingMatchType);
                    }}
                  >
                    <SelectItem key="campaign_id" id="campaign_id">Campaign ID</SelectItem>
                    <SelectItem key="ad_id" id="ad_id">Ad ID (per creative)</SelectItem>
                    <SelectItem key="adset_id" id="adset_id">Ad Set ID</SelectItem>
                    <SelectItem key="form_id" id="form_id">Meta Form ID</SelectItem>
                    <SelectItem key="url_domain" id="url_domain">URL / Domain</SelectItem>
                    <SelectItem key="keyword" id="keyword">Custom Keyword</SelectItem>
                  </Select>

                  <Input
                    label="ID / Domain / Keyword"
                    placeholder="e.g., 120250209910310543 or BP2"
                    value={newRuleValue}
                    onChange={setNewRuleValue}
                  />

                  <Select
                    label="Assign Project"
                    selectedKey={newRuleProject}
                    onSelectionChange={(k) => {
                      if (k) setNewRuleProject(String(k));
                    }}
                  >
                    {projectNames.map((p) => (
                      <SelectItem key={p} id={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </Select>

                  <Select
                    label="Plot Size Override"
                    selectedKey={newRulePlotSize}
                    onSelectionChange={(k) => {
                      if (k) setNewRulePlotSize(String(k));
                    }}
                  >
                    <SelectItem key="auto" id="auto">Auto / From Form</SelectItem>
                    <SelectItem key="30×40 (1200 sq.ft)" id="30×40 (1200 sq.ft)">30×40 (1200 sq.ft)</SelectItem>
                    <SelectItem key="30×45 (1350 sq.ft)" id="30×45 (1350 sq.ft)">30×45 (1350 sq.ft)</SelectItem>
                    <SelectItem key="30×50 (1500 sq.ft)" id="30×50 (1500 sq.ft)">30×50 (1500 sq.ft)</SelectItem>
                    <SelectItem key="40×60 (2400 sq.ft)" id="40×60 (2400 sq.ft)">40×60 (2400 sq.ft)</SelectItem>
                    <SelectItem key="50×80 (4000 sq.ft)" id="50×80 (4000 sq.ft)">50×80 (4000 sq.ft)</SelectItem>
                    <SelectItem key="Corner Plot" id="Corner Plot">Corner Plot</SelectItem>
                  </Select>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div className="w-full min-w-0 flex-1 sm:min-w-60">
                    <Input
                      label="Label (optional)"
                      placeholder="e.g., C45 | BP2 | Leads | Bangalore"
                      value={newRuleLabel}
                      onChange={setNewRuleLabel}
                    />
                  </div>
                  <Button
                    variant="secondary"
                    size="small"
                    leadingIcon={RiAddLine}
                    disabled={!newRuleValue.trim()}
                    onClick={handleAddRoutingRule}
                  >
                    Add Rule
                  </Button>
                </div>
              </div>

              <Divider />

              <div className="flex flex-col gap-2">
                <h4 className="text-caption-1-semibold text-text-secondary">
                  Active Project Routing Rules ({routingDraft.rules.length})
                </h4>
                {routingDraft.rules.length === 0 ? (
                  <p className="rounded-xl border border-separator-border bg-background-secondary-default px-3 py-4 text-center text-caption-1-regular text-text-tertiary">
                    No explicit ID rules added yet. Campaign short codes (<code dir="ltr">AGC</code>, <code dir="ltr">BP1</code>, <code dir="ltr">BP2</code>) from #projects still apply automatically.
                  </p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {routingDraft.rules.map((rule) => (
                      <div
                        key={rule.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-separator-border bg-background-secondary-default px-3 py-2 text-caption-1-regular"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Chip variant="subtle" color="neutral">
                            {rule.matchType}
                          </Chip>
                          <code dir="ltr" className="text-text-primary">
                            {rule.matchValue}
                          </code>
                          {rule.label && (
                            <span className="text-text-tertiary">
                              ({rule.label})
                            </span>
                          )}
                          <span className="text-text-tertiary">→</span>
                          <Chip variant="subtle" color="blue">
                            {rule.project}
                          </Chip>
                          {rule.plotSize && (
                            <Chip variant="subtle" color="lime">
                              {rule.plotSize}
                            </Chip>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="xs"
                          leadingIcon={RiDeleteBinLine}
                          aria-label={`Remove rule ${rule.matchValue}`}
                          onClick={() =>
                            setRoutingDraft((prev) => ({
                              ...prev,
                              rules: prev.rules.filter((r) => r.id !== rule.id),
                            }))
                          }
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  variant="primary"
                  size="small"
                  leadingIcon={RiSave3Line}
                  disabled={savingRouting}
                  onClick={handleSaveProjectRouting}
                >
                  {savingRouting ? "Saving…" : "Save Routing Rules"}
                </Button>
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={RiRefreshLine}
                  disabled={reroutingLeads}
                  onClick={() => handleReapplyRouting(true)}
                >
                  {reroutingLeads
                    ? "Re-evaluating…"
                    : "Re-check Dec 8+ & General Leads"}
                </Button>
              </div>
            </div>
          </TabPanel>
        </Tabs>
      </section>

      {/* 3. Recent Ingestion Event Log */}
      <section className="flex flex-col gap-3 rounded-3xl border border-border-button-default bg-background-secondary-default p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h2 className="text-title-3-semibold text-text-primary">
              Recent Webhook Ingestion Log
            </h2>
            <p className="text-caption-1-regular text-text-tertiary">
              Last 50 live deliveries received across Website, Portals, Meta Ads, Google Ads, and WhatsApp.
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
            No webhook events recorded yet. Once you connect a source or click Run Endpoint Test, live deliveries appear here.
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
                  <SourceChip source={evt.source} />
                  <span className="text-caption-1-regular text-text-secondary">
                    {evt.project}
                  </span>
                </div>
                <div className="flex min-w-0 flex-wrap items-center gap-2 text-caption-1-regular text-text-tertiary">
                  <span className="max-w-full truncate sm:max-w-xs">{evt.message}</span>
                  <span className="shrink-0 tabular-nums">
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
