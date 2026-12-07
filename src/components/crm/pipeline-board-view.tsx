"use client";

import { useMemo, useState } from "react";
import {
  RiArrowRightLine,
  RiFilterOffLine,
  RiMapPinLine,
  RiPhoneLine,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { SearchField } from "@/components/base/search-field/search-field";
import { Select, SelectItem } from "@/components/base/select/select";
import {
  QUALIFICATION_CONFIG,
  SOURCE_CONFIG,
  STAGE_CONFIG,
  matchesLeadQuery,
  type Lead,
  type LeadStage,
} from "@/data/crm-data";
import { cx } from "@/utils/cx";

const BOARD_STAGES: LeadStage[] = [
  "New",
  "Contacted",
  "Qualified",
  "Visit Scheduled",
  "Visit Done",
  "Booked",
];

const NEXT_STAGE: Partial<Record<LeadStage, LeadStage>> = {
  New: "Contacted",
  Contacted: "Qualified",
  Qualified: "Visit Scheduled",
  "Visit Scheduled": "Visit Done",
  "Visit Done": "Booked",
};

const STAGE_WINDOW = 25;

export function PipelineBoardView({
  leads,
  onSelectLead,
  onAdvanceStage,
}: {
  leads: Lead[];
  onSelectLead: (lead: Lead) => void;
  onAdvanceStage: (leadId: string, nextStage: LeadStage) => void;
}) {
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState<string>("All");
  const [stageLimits, setStageLimits] = useState<Partial<Record<LeadStage, number>>>({});

  const projectOptions = useMemo(
    () => Array.from(new Set(leads.map((l) => l.project).filter(Boolean))).sort(),
    [leads],
  );

  const filteredLeads = useMemo(() => {
    const q = search.trim();
    return leads.filter((lead) => {
      if (projectFilter !== "All" && lead.project !== projectFilter) return false;
      if (q && !matchesLeadQuery(lead, q)) return false;
      return true;
    });
  }, [leads, projectFilter, search]);

  const hasFilters = search.trim().length > 0 || projectFilter !== "All";

  const showMoreInStage = (stage: LeadStage, total: number) => {
    setStageLimits((prev) => ({
      ...prev,
      [stage]: Math.min(total, (prev[stage] ?? STAGE_WINDOW) + STAGE_WINDOW),
    }));
  };

  const resetStageLimit = (stage: LeadStage) => {
    setStageLimits((prev) => ({
      ...prev,
      [stage]: STAGE_WINDOW,
    }));
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-separator-border bg-background-secondary-default px-4 py-3">
        <div className="flex flex-col">
          <h2 className="text-headline-medium text-text-primary">Stage Pipeline Board</h2>
          <p className="text-caption-1-regular text-text-tertiary">
            Showing {filteredLeads.length} leads across {BOARD_STAGES.length} active stages (first {STAGE_WINDOW} per column for fast scrolling)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SearchField
            aria-label="Filter pipeline cards"
            placeholder="Filter name, phone, city…"
            size="small"
            value={search}
            onChange={setSearch}
            className="w-56"
          />

          <Select
            aria-label="Filter pipeline by project"
            size="sm"
            selectedKey={projectFilter}
            onSelectionChange={(key) => {
              if (key) setProjectFilter(String(key));
            }}
          >
            <SelectItem key="All" id="All">
              All Projects
            </SelectItem>
            {projectOptions.map((project) => (
              <SelectItem key={project} id={project}>
                {project}
              </SelectItem>
            ))}
          </Select>

          {hasFilters && (
            <Button
              variant="ghost"
              size="small"
              leadingIcon={RiFilterOffLine}
              onClick={() => {
                setSearch("");
                setProjectFilter("All");
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {BOARD_STAGES.map((stage) => {
          const stageLeads = filteredLeads.filter((l) => l.stage === stage);
          const limit = stageLimits[stage] ?? STAGE_WINDOW;
          const visibleLeads = stageLeads.slice(0, limit);
          const remaining = stageLeads.length - visibleLeads.length;
          const config = STAGE_CONFIG[stage];
          const nextStage = NEXT_STAGE[stage];

          return (
            <div
              key={stage}
              className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-3 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5 px-1">
                <Chip variant="bold" color={config.chipColor}>
                  {config.label}
                </Chip>
                <span className="text-caption-1-medium text-text-secondary tabular-nums">
                  {stageLeads.length} {stageLeads.length === 1 ? "lead" : "leads"}
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                {stageLeads.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-separator-border p-4 text-center text-caption-1-regular text-text-tertiary">
                    {hasFilters ? `No matching leads in ${stage}` : `No leads in ${stage}`}
                  </div>
                ) : (
                  visibleLeads.map((lead) => {
                    const qual = QUALIFICATION_CONFIG[lead.qualification];
                    return (
                      <div
                        key={lead.id}
                        className={cx(
                          "flex flex-col gap-2 rounded-xl border border-separator-border bg-background-primary-default p-3 transition-colors hover:border-border-button-hover hover:bg-background-primary-hover",
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectLead(lead)}
                            className="min-w-0 cursor-pointer rounded-md text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                          >
                            <p className="truncate text-body-medium text-text-primary hover:underline">
                              {lead.name}
                            </p>
                            <p className="truncate text-caption-1-regular text-text-tertiary">
                              {lead.project}
                            </p>
                          </button>
                          {nextStage && (
                            <Button
                              iconOnly
                              size="small"
                              variant="ghost"
                              leadingIcon={RiArrowRightLine}
                              aria-label={`Move ${lead.name} to ${nextStage}`}
                              title={`Move to ${nextStage}`}
                              onClick={() => onAdvanceStage(lead.id, nextStage)}
                            />
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <Chip variant="subtle" color={SOURCE_CONFIG[lead.source]}>
                            {lead.source}
                          </Chip>
                          <Chip variant="caption" color={qual.chipColor}>
                            {qual.label}
                          </Chip>
                        </div>

                        <p className="text-caption-1-regular text-text-secondary">
                          Plot: {lead.plotSize}
                        </p>

                        {lead.siteVisit.status === "Scheduled" || lead.siteVisit.status === "Rescheduled" ? (
                          <div className="flex items-center gap-1.5 rounded-lg bg-status-orange-background px-2 py-1 text-caption-1-medium text-status-orange-text">
                            <RiMapPinLine className="size-3.5 shrink-0" aria-hidden />
                            <span className="truncate">
                              Visit: {lead.siteVisit.date}, {lead.siteVisit.time}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 border-t border-separator-border pt-2 text-caption-1-regular text-text-tertiary">
                            <RiPhoneLine className="size-3.5 shrink-0" aria-hidden />
                            <span className="truncate">{lead.nextFollowUp}</span>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}

                {remaining > 0 && (
                  <Button
                    variant="secondary"
                    size="small"
                    className="w-full"
                    onClick={() => showMoreInStage(stage, stageLeads.length)}
                  >
                    Show {Math.min(STAGE_WINDOW, remaining)} more ({remaining} left)
                  </Button>
                )}

                {limit > STAGE_WINDOW && stageLeads.length > STAGE_WINDOW && (
                  <Button
                    variant="ghost"
                    size="small"
                    className="w-full"
                    onClick={() => resetStageLimit(stage)}
                  >
                    Collapse to first {STAGE_WINDOW}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
