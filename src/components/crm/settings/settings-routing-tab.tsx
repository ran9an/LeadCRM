"use client";

import { useMemo, useState } from "react";
import {
  RiAddLine,
  RiDeleteBinLine,
  RiRefreshLine,
  RiSave3Line,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Divider } from "@/components/base/divider/divider";
import { Input } from "@/components/base/input/input";
import { Select, SelectItem } from "@/components/base/select/select";
import {
  DEFAULT_PROJECT_NAMES,
  DEFAULT_PROJECT_ROUTING_CONFIG,
  GENERAL_ENQUIRY_PROJECT,
  type Lead,
  type PlotSizePref,
  type ProjectRoutingConfig,
  type ProjectRoutingMatchType,
  type ProjectRoutingRule,
} from "@/data/crm-data";

export function SettingsRoutingTab({
  leads = [],
  projectNames = DEFAULT_PROJECT_NAMES,
  projectRoutingConfig = DEFAULT_PROJECT_ROUTING_CONFIG,
  onSaveProjectRoutingConfig,
  onReapplyProjectRouting,
  onSaved,
}: {
  leads?: Lead[];
  projectNames?: string[];
  projectRoutingConfig?: ProjectRoutingConfig;
  onSaveProjectRoutingConfig?: (next: ProjectRoutingConfig) => Promise<void>;
  onReapplyProjectRouting?: (includeRecentAttributed?: boolean) => Promise<void>;
  onSaved?: () => void;
}) {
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
  const [prevRoutingConfig, setPrevRoutingConfig] =
    useState<ProjectRoutingConfig>(projectRoutingConfig);
  const [savingRouting, setSavingRouting] = useState(false);
  const [reroutingLeads, setReroutingLeads] = useState(false);

  if (projectRoutingConfig !== prevRoutingConfig) {
    setPrevRoutingConfig(projectRoutingConfig);
    setRoutingDraft(projectRoutingConfig);
  }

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
      if (
        l.campaignId &&
        !mappedKeys.has(`campaign_id:${l.campaignId.toLowerCase()}`)
      ) {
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
      onSaved?.();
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
      onSaved?.();
    } finally {
      setReroutingLeads(false);
    }
  };

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
        <p className="text-caption-1-regular text-text-tertiary">
          Segregates incoming leads automatically without hardcoding:{" "}
          <strong>1)</strong> Explicit Form / Quiz Answer →{" "}
          <strong>2)</strong> Campaign Structure (<code dir="ltr">AGC</code>,{" "}
          <code dir="ltr">BP1</code>, <code dir="ltr">BP2</code>) →{" "}
          <strong>3)</strong> Exact Campaign / Ad / Form / Domain Rules below →{" "}
          <strong>4)</strong> Ad copy &amp; message keywords →{" "}
          <strong>5)</strong> Fallback.
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Select
            label="Fallback when no project is detected"
            selectedKey={routingDraft.fallbackMode}
            onSelectionChange={(k) => {
              if (k) {
                setRoutingDraft((prev) => ({
                  ...prev,
                  fallbackMode: String(
                    k,
                  ) as ProjectRoutingConfig["fallbackMode"],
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
                Unmapped Meta Campaigns &amp; Forms Seen in Leads (
                {discoveredUnmappedCampaigns.length})
              </h4>
              <div className="flex flex-col gap-2">
                {discoveredUnmappedCampaigns.map((item) => (
                  <div
                    key={`${item.matchType}:${item.matchValue}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-separator-border bg-background-primary-default px-3 py-2 text-caption-1-regular"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-caption-1-semibold text-text-primary">
                        {item.label}
                      </p>
                      <p className="text-text-tertiary">
                        <code dir="ltr">
                          {item.matchType}: {item.matchValue}
                        </code>{" "}
                        · {item.count} leads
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
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Select
              label="Match Field"
              selectedKey={newRuleType}
              onSelectionChange={(k) => {
                if (k) setNewRuleType(String(k) as ProjectRoutingMatchType);
              }}
            >
              <SelectItem key="campaign_id" id="campaign_id">
                Campaign ID
              </SelectItem>
              <SelectItem key="ad_id" id="ad_id">
                Ad ID (per creative)
              </SelectItem>
              <SelectItem key="adset_id" id="adset_id">
                Ad Set ID
              </SelectItem>
              <SelectItem key="form_id" id="form_id">
                Meta Form ID
              </SelectItem>
              <SelectItem key="url_domain" id="url_domain">
                URL / Domain
              </SelectItem>
              <SelectItem key="keyword" id="keyword">
                Custom Keyword
              </SelectItem>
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
              <SelectItem key="auto" id="auto">
                Auto / From Form
              </SelectItem>
              <SelectItem key="30×40 (1200 sq.ft)" id="30×40 (1200 sq.ft)">
                30×40 (1200 sq.ft)
              </SelectItem>
              <SelectItem key="30×45 (1350 sq.ft)" id="30×45 (1350 sq.ft)">
                30×45 (1350 sq.ft)
              </SelectItem>
              <SelectItem key="30×50 (1500 sq.ft)" id="30×50 (1500 sq.ft)">
                30×50 (1500 sq.ft)
              </SelectItem>
              <SelectItem key="40×60 (2400 sq.ft)" id="40×60 (2400 sq.ft)">
                40×60 (2400 sq.ft)
              </SelectItem>
              <SelectItem key="50×80 (4000 sq.ft)" id="50×80 (4000 sq.ft)">
                50×80 (4000 sq.ft)
              </SelectItem>
              <SelectItem key="Corner Plot" id="Corner Plot">
                Corner Plot
              </SelectItem>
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
            <p className="rounded-xl border border-separator-border bg-background-primary-default px-3 py-4 text-center text-caption-1-regular text-text-tertiary">
              No explicit ID rules added yet. Campaign short codes (
              <code dir="ltr">AGC</code>, <code dir="ltr">BP1</code>,{" "}
              <code dir="ltr">BP2</code>) from Projects still apply automatically.
            </p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {routingDraft.rules.map((rule) => (
                <div
                  key={rule.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-separator-border bg-background-primary-default px-3 py-2 text-caption-1-regular"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Chip variant="subtle" color="neutral">
                      {rule.matchType}
                    </Chip>
                    <code dir="ltr" className="text-text-primary">
                      {rule.matchValue}
                    </code>
                    {rule.label && (
                      <span className="text-text-tertiary">({rule.label})</span>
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
    </div>
  );
}
