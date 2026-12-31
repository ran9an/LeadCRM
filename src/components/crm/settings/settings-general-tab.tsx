"use client";

import { useState } from "react";
import {
  RiArrowRightLine,
  RiLogoutBoxRLine,
  RiShieldCheckLine,
  RiUpload2Line,
} from "@remixicon/react";
import {
  SettingsCard,
  SettingsRow,
  SettingsSectionLabel,
} from "@/components/application/settings/settings-rows";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Switch } from "@/components/base/switch/switch";
import type { CrmUser } from "@/data/crm-data";
import { CRM_VERSION } from "@/data/crm-version";
import type { WebhookHealth } from "./settings-shared";

export type SettingsNavigateFn = (
  tab:
    | "general"
    | "profile"
    | "appearance"
    | "connections"
    | "integrations"
    | "capi"
    | "routing"
    | "webhook-logs"
    | "updates",
) => void;

export function SettingsGeneralTab({
  user,
  isAdmin,
  projectsCount,
  activeRepsCount,
  leadsCount,
  webhookAutoAssign,
  health,
  onToggleAutoAssign,
  onOpenImport,
  onSignOut,
  onNavigate,
  onClose,
}: {
  user: CrmUser;
  isAdmin: boolean;
  projectsCount: number;
  activeRepsCount: number;
  leadsCount: number;
  webhookAutoAssign: boolean;
  health: WebhookHealth | null;
  onToggleAutoAssign: (enabled: boolean) => Promise<void>;
  onOpenImport?: () => void;
  onSignOut: () => Promise<void> | void;
  onNavigate: SettingsNavigateFn;
  onClose: () => void;
}) {
  const [toggling, setToggling] = useState(false);

  const handleToggle = async (enabled: boolean) => {
    setToggling(true);
    try {
      await onToggleAutoAssign(enabled);
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="flex w-full flex-col gap-6">
      {/* Workspace Summary */}
      <div className="flex w-full flex-col gap-2">
        <SettingsSectionLabel>Workspace</SettingsSectionLabel>
        <SettingsCard>
          <SettingsRow
            label="Organization"
            description="Active CRM workspace and signed-in access level"
          >
            <div className="flex items-center gap-2">
              <span className="text-body-medium text-text-primary">
                {user.company || "Aloka Developers"}
              </span>
              <Chip variant="subtle" color={isAdmin ? "purple" : "blue"}>
                {user.role}
              </Chip>
            </div>
          </SettingsRow>
          <SettingsRow
            label="Live Workspace Footprint"
            description={
              isAdmin
                ? "Active projects, round-robin eligible reps, and tracked leads"
                : "Active projects and leads assigned to your account"
            }
          >
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <Chip variant="subtle" color="neutral">
                {projectsCount} projects
              </Chip>
              {isAdmin && (
                <Chip variant="subtle" color="neutral">
                  {activeRepsCount} active reps
                </Chip>
              )}
              <Chip variant="subtle" color="blue">
                {leadsCount} leads
              </Chip>
            </div>
          </SettingsRow>
          <SettingsRow
            label="CRM Version"
            description="Release notes, new features, and recent fixes"
          >
            <Button
              variant="secondary"
              size="small"
              trailingIcon={RiArrowRightLine}
              onClick={() => onNavigate("updates")}
            >
              {CRM_VERSION}
            </Button>
          </SettingsRow>
        </SettingsCard>
      </div>

      {/* Admin Routing & Health */}
      {isAdmin && (
        <div className="flex w-full flex-col gap-2">
          <SettingsSectionLabel>Lead Routing &amp; System Health</SettingsSectionLabel>
          <SettingsCard>
            <SettingsRow
              label="Auto-assign incoming webhook leads"
              description={
                webhookAutoAssign
                  ? "Round-robin across active project sales reps"
                  : "Hold incoming leads in Unassigned Queue for manual triage"
              }
            >
              <Switch
                aria-label="Toggle automatic round-robin assignment for incoming webhook leads"
                isSelected={webhookAutoAssign}
                isDisabled={toggling}
                onChange={handleToggle}
              />
            </SettingsRow>
            <SettingsRow
              label="Server Integration Health"
              description="Live webhook security and Meta Graph API readiness"
            >
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                {health ? (
                  <>
                    <Chip
                      variant="subtle"
                      color={health.serviceRoleConfigured ? "lime" : "rose"}
                    >
                      {health.serviceRoleConfigured ? "Server Key Active" : "Missing Key"}
                    </Chip>
                    <Chip
                      variant="subtle"
                      color={health.secretRequired ? "lime" : "orange"}
                    >
                      {health.secretRequired ? "Secret Active" : "Secret Unset"}
                    </Chip>
                  </>
                ) : (
                  <Chip variant="subtle" color="neutral">
                    Checking…
                  </Chip>
                )}
              </div>
            </SettingsRow>
            <SettingsRow
              label="Technical Setup"
              description="Manage direct webhooks, Meta Ads API, CAPI, and routing rules"
            >
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={RiShieldCheckLine}
                  onClick={() => onNavigate("connections")}
                >
                  Connections
                </Button>
              </div>
            </SettingsRow>
          </SettingsCard>
        </div>
      )}

      {/* Data Tools (Admin only) */}
      {isAdmin && onOpenImport && (
        <div className="flex w-full flex-col gap-2">
          <SettingsSectionLabel>Data Management</SettingsSectionLabel>
          <SettingsCard>
            <SettingsRow
              label="Bulk Import Leads"
              description="Import leads from Google Sheets or CSV with deduplication and project mapping"
            >
              <Button
                variant="secondary"
                size="small"
                leadingIcon={RiUpload2Line}
                onClick={() => {
                  onClose();
                  onOpenImport();
                }}
              >
                Import CSV
              </Button>
            </SettingsRow>
          </SettingsCard>
        </div>
      )}

      {/* Session */}
      <div className="flex w-full flex-col gap-2">
        <SettingsSectionLabel>Session</SettingsSectionLabel>
        <SettingsCard>
          <SettingsRow
            label="Signed in as"
            description="Sign out from this browser session"
          >
            <div className="flex flex-wrap items-center justify-end gap-2">
              <span
                dir="ltr"
                className="text-body-2-regular text-text-secondary"
              >
                {user.email}
              </span>
              <Button
                variant="secondary"
                size="small"
                leadingIcon={RiLogoutBoxRLine}
                onClick={async () => {
                  onClose();
                  await onSignOut();
                }}
              >
                Sign out
              </Button>
            </div>
          </SettingsRow>
        </SettingsCard>
      </div>
    </div>
  );
}
