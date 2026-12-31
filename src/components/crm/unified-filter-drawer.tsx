"use client";

import { useState } from "react";
import {
  RiCalendarLine,
  RiFilter3Line,
  RiFilterOffLine,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Divider } from "@/components/base/divider/divider";
import {
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
} from "@/components/base/drawer/drawer";
import { Input } from "@/components/base/input/input";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { Select, SelectItem } from "@/components/base/select/select";
import { SourceLogo } from "@/components/crm/source-badge";
import {
  formatLeadDateShort,
  GENERAL_ENQUIRY_PROJECT,
  type DateBounds,
  type LeadDateField,
  type LeadDatePreset,
  type LeadSource,
  type LeadStage,
  type QualificationStatus,
  type SalesRep,
} from "@/data/crm-data";
import { cx } from "@/utils/cx";

const DATE_PRESETS: { key: Exclude<LeadDatePreset, "custom">; label: string }[] = [
  { key: "all", label: "All Time" },
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "7d", label: "Last 7 Days" },
  { key: "30d", label: "Last 30 Days" },
  { key: "this_month", label: "This Month" },
  { key: "last_month", label: "Last Month" },
];

const SOURCES: ("All" | LeadSource)[] = [
  "All",
  "Meta Ads",
  "Google Ads",
  "Housing.com",
  "Magicbricks",
  "99acres",
  "Website",
  "WhatsApp",
  "Social Media",
  "Referral",
];

const QUALIFICATIONS: ("All" | QualificationStatus)[] = [
  "All",
  "Hot",
  "Warm",
  "Cold",
  "Junk",
  "Pending",
];

const STAGES: ("All" | LeadStage)[] = [
  "All",
  "New",
  "Contacted",
  "Qualified",
  "Visit Scheduled",
  "Visit Done",
  "Booked",
  "Not Interested",
];

export interface UnifiedFilterProps {
  salesReps?: SalesRep[];
  projectNames: string[];
  repFilter: string;
  sourceFilter: "All" | LeadSource;
  qualFilter: "All" | QualificationStatus;
  stageFilter: "All" | LeadStage;
  projectFilter: string;
  datePreset: LeadDatePreset;
  customDateRange: DateBounds | null;
  resolvedDateBounds: DateBounds | null;
  dateField: LeadDateField;
  filteredCount: number;
  totalCount: number;
  activeCount: number;
  onRepChange: (repId: string) => void;
  onSourceChange: (source: "All" | LeadSource) => void;
  onQualChange: (qual: "All" | QualificationStatus) => void;
  onStageChange: (stage: "All" | LeadStage) => void;
  onProjectChange: (project: string) => void;
  onDatePresetChange: (preset: LeadDatePreset) => void;
  onCustomDateRangeChange: (bounds: DateBounds | null) => void;
  onDateFieldChange: (field: LeadDateField) => void;
  onResetAll: () => void;
}

export function UnifiedFilterControl({
  salesReps,
  projectNames,
  repFilter,
  sourceFilter,
  qualFilter,
  stageFilter,
  projectFilter,
  datePreset,
  customDateRange,
  resolvedDateBounds,
  dateField,
  filteredCount,
  totalCount,
  activeCount,
  onRepChange,
  onSourceChange,
  onQualChange,
  onStageChange,
  onProjectChange,
  onDatePresetChange,
  onCustomDateRangeChange,
  onDateFieldChange,
  onResetAll,
}: UnifiedFilterProps) {
  const [open, setOpen] = useState(false);

  const activeStart =
    datePreset === "custom"
      ? customDateRange?.startDate ?? ""
      : resolvedDateBounds?.startDate ?? "";
  const activeEnd =
    datePreset === "custom"
      ? customDateRange?.endDate ?? ""
      : resolvedDateBounds?.endDate ?? "";

  return (
    <>
      <Button
        variant={activeCount > 0 ? "primary" : "secondary"}
        size="small"
        leadingIcon={RiFilter3Line}
        className={
          activeCount === 0
            ? "border-status-blue-text/20 bg-status-blue-background/20 text-status-blue-text hover:border-status-blue-text/35 hover:bg-status-blue-background/35"
            : undefined
        }
        onClick={() => setOpen(true)}
      >
        <span className="inline-flex items-center gap-1.5">
          <span>Filter</span>
          {activeCount > 0 && (
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-text-white/20 px-1.5 py-0.5 text-caption-1-semibold text-text-white tabular-nums">
              {activeCount}
            </span>
          )}
        </span>
      </Button>

      <Drawer
        isOpen={open}
        onOpenChange={setOpen}
        placement="end"
        size="md"
        aria-label="Filter leads"
      >
        {({ close }) => (
          <>
            <DrawerHeader
              title="Filter"
              description="Filter leads by date, representative, source, qualification, stage, and project."
            />

            <DrawerBody className="flex flex-col gap-5">
              {/* 1. Date Range Section */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-caption-1-semibold text-text-secondary">
                    <RiCalendarLine className="size-4 text-foreground-icon-secondary" aria-hidden />
                    <span>Date Range</span>
                  </span>
                  {resolvedDateBounds && (
                    <span className="text-caption-1-regular text-text-tertiary tabular-nums">
                      {resolvedDateBounds.startDate === resolvedDateBounds.endDate
                        ? formatLeadDateShort(resolvedDateBounds.startDate)
                        : `${formatLeadDateShort(resolvedDateBounds.startDate)} – ${formatLeadDateShort(resolvedDateBounds.endDate)}`}
                    </span>
                  )}
                </div>

                <SegmentedControl
                  aria-label="Date field to filter"
                  selectedKeys={[dateField]}
                  onSelectionChange={(keys) => {
                    const first = Array.from(keys)[0];
                    if (first) onDateFieldChange(String(first) as LeadDateField);
                  }}
                >
                  <SegmentedControlItem id="created">Inquiry Date</SegmentedControlItem>
                  <SegmentedControlItem id="visit">Site Visit Date</SegmentedControlItem>
                </SegmentedControl>

                <div className="flex flex-wrap gap-1.5">
                  {DATE_PRESETS.map((preset) => {
                    const selected = datePreset === preset.key;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => {
                          onDatePresetChange(preset.key);
                          if (preset.key === "all") onCustomDateRangeChange(null);
                        }}
                        className={cx(
                          "cursor-pointer rounded-full border px-3 py-1 text-caption-1-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                          selected
                            ? "border-accent-600 bg-accent-600 text-text-white"
                            : "border-border-button-default bg-background-primary-default text-text-secondary hover:border-border-button-hover hover:bg-background-primary-hover",
                        )}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="From Date"
                    type="date"
                    value={activeStart}
                    onChange={(val) => {
                      const nextStart = val.trim();
                      const nextEnd = activeEnd && activeEnd >= nextStart ? activeEnd : nextStart;
                      if (!nextStart) {
                        onDatePresetChange("all");
                        onCustomDateRangeChange(null);
                        return;
                      }
                      onCustomDateRangeChange({
                        startDate: nextStart,
                        endDate: nextEnd || nextStart,
                      });
                      onDatePresetChange("custom");
                    }}
                  />
                  <Input
                    label="To Date"
                    type="date"
                    value={activeEnd}
                    onChange={(val) => {
                      const nextEnd = val.trim();
                      const nextStart = activeStart && activeStart <= nextEnd ? activeStart : nextEnd;
                      if (!nextEnd) {
                        onDatePresetChange("all");
                        onCustomDateRangeChange(null);
                        return;
                      }
                      onCustomDateRangeChange({
                        startDate: nextStart || nextEnd,
                        endDate: nextEnd,
                      });
                      onDatePresetChange("custom");
                    }}
                  />
                </div>
              </div>

              <Divider />

              {/* 2. Representative */}
              {salesReps && (
                <Select
                  label="Sales Representative"
                  selectedKey={repFilter}
                  onSelectionChange={(key) => {
                    if (key) onRepChange(String(key));
                  }}
                >
                  <SelectItem key="All" id="All">
                    All Representatives
                  </SelectItem>
                  <SelectItem key="unassigned" id="unassigned">
                    Unassigned Queue
                  </SelectItem>
                  {salesReps.map((rep) => (
                    <SelectItem key={rep.id} id={rep.id}>
                      {rep.isActive ? rep.name : `${rep.name} (Inactive)`}
                    </SelectItem>
                  ))}
                </Select>
              )}

              {/* 3. Lead Source & Qualification */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Select
                  label="Lead Source"
                  selectedKey={sourceFilter}
                  onSelectionChange={(key) => {
                    if (key) onSourceChange(String(key) as "All" | LeadSource);
                  }}
                >
                  {SOURCES.map((src) => (
                    <SelectItem
                      key={src}
                      id={src}
                      textValue={src === "All" ? "All Sources" : src}
                    >
                      {src === "All" ? (
                        "All Sources"
                      ) : (
                        <>
                          <SourceLogo source={src} size="sm" />
                          <span>{src}</span>
                        </>
                      )}
                    </SelectItem>
                  ))}
                </Select>

                <Select
                  label="Qualification"
                  selectedKey={qualFilter}
                  onSelectionChange={(key) => {
                    if (key) onQualChange(String(key) as "All" | QualificationStatus);
                  }}
                >
                  {QUALIFICATIONS.map((q) => (
                    <SelectItem key={q} id={q}>
                      {q === "All" ? "All Qualifications" : q}
                    </SelectItem>
                  ))}
                </Select>
              </div>

              {/* 4. Lead Stage & Project */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Select
                  label="Lead Stage"
                  selectedKey={stageFilter}
                  onSelectionChange={(key) => {
                    if (key) onStageChange(String(key) as "All" | LeadStage);
                  }}
                >
                  {STAGES.map((st) => (
                    <SelectItem key={st} id={st}>
                      {st === "All" ? "All Stages" : st}
                    </SelectItem>
                  ))}
                </Select>

                <Select
                  label="Project"
                  selectedKey={projectFilter}
                  onSelectionChange={(key) => {
                    if (key) onProjectChange(String(key));
                  }}
                >
                  <SelectItem key="All" id="All">
                    All Projects
                  </SelectItem>
                  {projectNames.map((proj) => (
                    <SelectItem key={proj} id={proj}>
                      {proj}
                    </SelectItem>
                  ))}
                  {!projectNames.includes(GENERAL_ENQUIRY_PROJECT) && (
                    <SelectItem key={GENERAL_ENQUIRY_PROJECT} id={GENERAL_ENQUIRY_PROJECT}>
                      {GENERAL_ENQUIRY_PROJECT}
                    </SelectItem>
                  )}
                </Select>
              </div>
            </DrawerBody>

            <DrawerFooter className="flex flex-wrap items-center justify-between gap-2">
              <Chip variant="subtle" color={activeCount > 0 ? "blue" : "neutral"} className="tabular-nums">
                {filteredCount} of {totalCount} leads
              </Chip>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={RiFilterOffLine}
                  disabled={activeCount === 0}
                  onClick={onResetAll}
                >
                  Reset
                </Button>
                <Button
                  variant="primary"
                  size="small"
                  onClick={close}
                >
                  Done
                </Button>
              </div>
            </DrawerFooter>
          </>
        )}
      </Drawer>
    </>
  );
}
