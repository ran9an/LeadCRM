"use client";

import { RiArrowRightSLine } from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { ProgressBar } from "@/components/base/progress/progress";
import { STAGE_CONFIG, type Lead, type LeadStage } from "@/data/crm-data";
import { cx } from "@/utils/cx";

const PIPELINE_STAGES: LeadStage[] = [
  "New",
  "Contacted",
  "Qualified",
  "Visit Scheduled",
  "Visit Done",
  "Booked",
];

export function PipelineSummaryCard({
  leads,
  onSelectStage,
  className,
}: {
  leads: Lead[];
  onSelectStage?: (stage: LeadStage) => void;
  className?: string;
}) {
  const activeLeads = leads.filter((lead) => lead.stage !== "Not Interested");
  const totalCount = activeLeads.length;

  return (
    <section
      className={cx(
        "flex flex-col justify-between gap-4 rounded-2xl border border-separator-border bg-background-secondary-default p-4 shadow-xs",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-headline-medium text-text-primary">My Lead Pipeline</h2>
          <p className="text-caption-1-regular text-text-tertiary">
            Lead count by stage from initial call to site visit &amp; booking
          </p>
        </div>
        <Chip variant="subtle" color="neutral" className="tabular-nums">
          {totalCount} active leads
        </Chip>
      </div>

      <div className="flex flex-col gap-2.5">
        {PIPELINE_STAGES.map((stage) => {
          const stageLeads = leads.filter((l) => l.stage === stage);
          const share = totalCount > 0 ? Math.round((stageLeads.length / totalCount) * 100) : 0;
          const config = STAGE_CONFIG[stage];

          return (
            <button
              key={stage}
              type="button"
              onClick={() => onSelectStage?.(stage)}
              className="group flex w-full cursor-pointer flex-col gap-1.5 rounded-xl border border-separator-border bg-background-primary-default p-2.5 text-start transition-colors hover:border-border-button-hover hover:bg-background-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Chip variant="bold" color={config.chipColor}>
                    {config.label}
                  </Chip>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-body-medium text-text-primary tabular-nums">
                    {stageLeads.length} {stageLeads.length === 1 ? "lead" : "leads"}
                  </span>
                  <span className="w-9 text-end text-caption-1-regular text-text-tertiary tabular-nums">
                    {share}%
                  </span>
                  <RiArrowRightSLine
                    className="size-4 text-foreground-icon-tertiary transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-text-primary motion-reduce:transition-none"
                    aria-hidden
                  />
                </div>
              </div>
              <ProgressBar
                aria-label={`${stage} lead share`}
                value={share}
                size="sm"
                showValueLabel={false}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
