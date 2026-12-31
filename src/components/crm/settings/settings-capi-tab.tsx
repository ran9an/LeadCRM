"use client";

import { useState } from "react";
import { RiSave3Line, RiSendPlane2Line } from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Divider } from "@/components/base/divider/divider";
import { Input } from "@/components/base/input/input";
import { Switch } from "@/components/base/switch/switch";
import { toast } from "@/components/base/toast/toast";
import { SourceLogo } from "@/components/crm/source-badge";
import {
  DEFAULT_META_CAPI_CONFIG,
  type MetaCapiConfig,
  type MetaCapiEventLog,
} from "@/data/crm-data";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { CAPI_STATUS_COLOR } from "./settings-shared";

export function SettingsCapiTab({
  metaCapiConfig = DEFAULT_META_CAPI_CONFIG,
  metaCapiEvents = [],
  onSaveMetaCapiConfig,
  onRefresh,
  onSaved,
}: {
  metaCapiConfig?: MetaCapiConfig;
  metaCapiEvents?: MetaCapiEventLog[];
  onSaveMetaCapiConfig?: (next: MetaCapiConfig) => Promise<void>;
  onRefresh: () => Promise<void>;
  onSaved?: () => void;
}) {
  const [capiDraft, setCapiDraft] = useState<MetaCapiConfig>(metaCapiConfig);
  const [prevConfig, setPrevConfig] = useState<MetaCapiConfig>(metaCapiConfig);
  const [savingCapi, setSavingCapi] = useState(false);
  const [testingCapi, setTestingCapi] = useState(false);

  if (metaCapiConfig !== prevConfig) {
    setPrevConfig(metaCapiConfig);
    setCapiDraft(metaCapiConfig);
  }

  const handleSaveCapi = async () => {
    if (!onSaveMetaCapiConfig) return;
    setSavingCapi(true);
    try {
      await onSaveMetaCapiConfig(capiDraft);
      onSaved?.();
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

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-body-medium text-text-primary">
              <SourceLogo source="Meta Ads" size="md" />
              <span>Meta Conversions API (CAPI) &amp; Conversion Leads Sync</span>
            </h3>
            <p className="text-caption-1-regular text-text-tertiary">
              Routes Qualified, Visit Scheduled, Visit Done, Booked (Purchase value in INR), and Not Interested signals back to Meta Dataset{" "}
              <code dir="ltr">
                {capiDraft.pixelId || DEFAULT_META_CAPI_CONFIG.pixelId}
              </code>{" "}
              across Website, Instant Forms, and CTWA WhatsApp.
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
              Send Lead / LeadSubmitted on capture (Website &amp; CTWA)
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
              isSelected={
                capiDraft.stageToggles.sendDisqualifiedOnNotInterested
              }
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
            Base Plot Purchase Value (1200 sq.ft INR — scales up for larger plots)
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
      </div>

      {/* Recent Delivery Log */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h4 className="text-body-2-medium text-text-secondary">
            Recent Meta CAPI Delivery Log ({metaCapiEvents.length})
          </h4>
          <span className="text-caption-1-regular text-text-tertiary">
            Tracks sent, deduplicated-skipped, and failed calls
          </span>
        </div>
        {metaCapiEvents.length === 0 ? (
          <p className="rounded-2xl border border-separator-border bg-background-secondary-default px-3 py-6 text-center text-caption-1-regular text-text-tertiary">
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
                  <Chip variant="subtle" color={CAPI_STATUS_COLOR[ev.status]}>
                    {ev.status}
                  </Chip>
                  <span className="text-caption-1-semibold text-text-primary">
                    {ev.eventName}
                  </span>
                  <span className="text-text-tertiary">{ev.actionSource}</span>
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
                  <span className="tabular-nums">
                    {new Date(ev.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
