"use client";

import { useMemo, useState } from "react";
import {
  RiCheckLine,
  RiErrorWarningLine,
  RiFileCopyLine,
  RiSendPlane2Line,
  RiShieldCheckLine,
} from "@remixicon/react";
import {
  SettingsCard,
  SettingsRow,
  SettingsSectionLabel,
} from "@/components/application/settings/settings-rows";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Switch } from "@/components/base/switch/switch";
import { toast } from "@/components/base/toast/toast";
import { SourceChip } from "@/components/crm/source-badge";
import type { Lead, WebhookEvent } from "@/data/crm-data";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { NATIVE_CHANNELS, type WebhookHealth } from "./settings-shared";

export function SettingsConnectionsTab({
  leads,
  events,
  autoAssignEnabled,
  health,
  metaReady,
  onHealthUpdate,
  onToggleAutoAssign,
  onRefresh,
  onSaved,
}: {
  leads: Lead[];
  events: WebhookEvent[];
  autoAssignEnabled: boolean;
  health: WebhookHealth | null;
  metaReady: boolean;
  onHealthUpdate: (updater: (prev: WebhookHealth | null) => WebhookHealth | null) => void;
  onToggleAutoAssign: (enabled: boolean) => Promise<void>;
  onRefresh: () => Promise<void>;
  onSaved?: () => void;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [testingEndpoint, setTestingEndpoint] = useState<string | null>(null);
  const [togglingRouting, setTogglingRouting] = useState(false);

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

  const handleToggleAutoAssign = async (enabled: boolean) => {
    setTogglingRouting(true);
    try {
      await onToggleAutoAssign(enabled);
      onHealthUpdate((prev) =>
        prev ? { ...prev, autoAssignEnabled: enabled } : prev,
      );
      onSaved?.();
    } finally {
      setTogglingRouting(false);
    }
  };

  const handleSendTest = async (
    path = "/api/webhooks/website",
    sourceLabel = "Website",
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
          notes: `Native ${sourceLabel} connectivity verification from Settings → Connections.`,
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

  return (
    <div className="flex w-full flex-col gap-6">
      {/* Status & Routing */}
      <div className="flex w-full flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <SettingsSectionLabel className="w-auto px-2">
            Direct Channel Status
          </SettingsSectionLabel>
          <Button
            variant="primary"
            size="small"
            leadingIcon={RiSendPlane2Line}
            disabled={testingEndpoint !== null}
            onClick={() => handleSendTest("/api/webhooks/website", "Website")}
          >
            {testingEndpoint ? "Testing…" : "Run Endpoint Test"}
          </Button>
        </div>

        <SettingsCard>
          <SettingsRow
            label="Security & Runtime Status"
            description="Every website, portal, ad network, and WhatsApp channel pushes directly into built-in endpoints with 10-digit phone deduplication."
          >
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <Chip variant="bold" color={autoAssignEnabled ? "blue" : "neutral"}>
                {autoAssignEnabled ? "Round-Robin" : "Unassigned Default"}
              </Chip>
              {health && (
                <Chip
                  variant="subtle"
                  color={health.serviceRoleConfigured ? "lime" : "rose"}
                >
                  {health.serviceRoleConfigured
                    ? "Server Key Active"
                    : "Missing Service Key"}
                </Chip>
              )}
              {health && (
                <Chip
                  variant="subtle"
                  color={health.secretRequired ? "lime" : "orange"}
                >
                  {health.secretRequired ? "Secret Protected" : "Secret Unset"}
                </Chip>
              )}
            </div>
          </SettingsRow>
          <SettingsRow
            label="Incoming Lead Routing"
            description={
              autoAssignEnabled
                ? "Auto-distribute across active project reps"
                : "Hold in Unassigned Queue for manual assignment"
            }
          >
            <div className="flex items-center gap-2">
              <RiShieldCheckLine
                className="hidden size-4 shrink-0 text-accent-600 sm:block"
                aria-hidden
              />
              <Switch
                aria-label="Toggle automatic round-robin assignment for incoming webhook leads"
                isSelected={autoAssignEnabled}
                isDisabled={togglingRouting}
                onChange={handleToggleAutoAssign}
              />
            </div>
          </SettingsRow>
        </SettingsCard>

        {health && !health.serviceRoleConfigured && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl border border-border-error-default bg-background-secondary-default p-3.5 text-caption-1-regular text-text-error-primary"
          >
            <RiErrorWarningLine className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div>
              <p className="text-caption-1-semibold">
                Server env variable missing: SUPABASE_SERVICE_ROLE_KEY
              </p>
              <p className="text-text-secondary">
                Add <code dir="ltr">SUPABASE_SERVICE_ROLE_KEY</code> and{" "}
                <code dir="ltr">CRM_WEBHOOK_SECRET</code> to your{" "}
                <code dir="ltr">crm.alokadevelopers.com</code> Node.js Environment Variables and restart/redeploy so live webhooks can write into Supabase.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Endpoint Cards */}
      <div className="flex w-full flex-col gap-2">
        <SettingsSectionLabel>
          Native Webhook Endpoints ({channelMetrics.length})
        </SettingsSectionLabel>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {channelMetrics.map((ch) => (
            <div
              key={ch.source}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-3.5"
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

              <div className="flex flex-col gap-0.5">
                <p className="text-body-medium text-text-primary">{ch.title}</p>
                <p className="text-caption-1-regular text-text-tertiary">
                  {ch.mechanism}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-separator-border bg-background-primary-default px-2.5 py-1.5">
                <code
                  dir="ltr"
                  className="min-w-0 flex-1 truncate text-caption-1-regular text-text-secondary"
                >
                  {ch.endpoint}
                </code>
                <Button
                  variant="ghost"
                  size="small"
                  iconOnly
                  leadingIcon={
                    copiedId === ch.source ? RiCheckLine : RiFileCopyLine
                  }
                  aria-label={`Copy ${ch.title} webhook URL`}
                  onClick={() =>
                    copyText(ch.source, ch.endpoint, `${ch.title} URL`)
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
