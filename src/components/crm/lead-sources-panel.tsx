"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_META_CAPI_CONFIG,
  DEFAULT_PROJECT_NAMES,
  DEFAULT_PROJECT_ROUTING_CONFIG,
  type Lead,
  type MetaCapiConfig,
  type MetaCapiEventLog,
  type ProjectRoutingConfig,
  type WebhookEvent,
} from "@/data/crm-data";
import { SettingsCapiTab } from "./settings/settings-capi-tab";
import { SettingsConnectionsTab } from "./settings/settings-connections-tab";
import { SettingsIntegrationsTab } from "./settings/settings-integrations-tab";
import { SettingsRoutingTab } from "./settings/settings-routing-tab";
import type {
  MetaIntegrationState,
  WebhookHealth,
} from "./settings/settings-shared";
import { SettingsWebhookLogsTab } from "./settings/settings-webhook-logs-tab";

export type { MetaIntegrationState };

/**
 * Legacy composite panel kept as a thin wrapper over the modular Settings tabs.
 * Primary UX lives inside CrmSettingsModal (opened via the Settings gear).
 */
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

  const metaReady = Boolean(
    health?.metaConfigured ||
      (metaConfig?.verifyToken?.trim() && metaConfig?.pageAccessToken?.trim()),
  );

  return (
    <div className="flex flex-col gap-6">
      <SettingsConnectionsTab
        leads={leads}
        events={events}
        autoAssignEnabled={autoAssignEnabled}
        health={health}
        metaReady={metaReady}
        onHealthUpdate={setHealth}
        onToggleAutoAssign={onToggleAutoAssign}
        onRefresh={onRefresh}
      />
      <SettingsIntegrationsTab
        metaConfig={metaConfig}
        onSaveMetaConfig={onSaveMetaConfig}
        onHealthUpdate={setHealth}
      />
      <SettingsCapiTab
        metaCapiConfig={metaCapiConfig}
        metaCapiEvents={metaCapiEvents}
        onSaveMetaCapiConfig={onSaveMetaCapiConfig}
        onRefresh={onRefresh}
      />
      <SettingsRoutingTab
        leads={leads}
        projectNames={projectNames}
        projectRoutingConfig={projectRoutingConfig}
        onSaveProjectRoutingConfig={onSaveProjectRoutingConfig}
        onReapplyProjectRouting={onReapplyProjectRouting}
      />
      <SettingsWebhookLogsTab events={events} onRefresh={onRefresh} />
    </div>
  );
}
