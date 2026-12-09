"use client";

import { useMemo } from "react";
import { parseDate } from "@internationalized/date";
import { RiCalendarLine, RiFilterOffLine } from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import {
  DateRangePicker,
  type DateRangeValue,
} from "@/components/base/date-picker/date-range-picker";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { Select, SelectItem } from "@/components/base/select/select";
import {
  formatLeadDateShort,
  type DateBounds,
  type LeadDateField,
  type LeadDatePreset,
} from "@/data/crm-data";
import { cx } from "@/utils/cx";

const PRESETS: { key: Exclude<LeadDatePreset, "custom" | "last_month">; label: string }[] = [
  { key: "all", label: "All" },
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "7d", label: "7D" },
  { key: "30d", label: "30D" },
  { key: "this_month", label: "Month" },
];

export function LeadDateFilterBar({
  preset,
  customRange,
  resolvedBounds,
  dateField,
  filteredCount,
  totalCount,
  onPresetChange,
  onCustomRangeChange,
  onDateFieldChange,
  onReset,
  className,
}: {
  preset: LeadDatePreset;
  customRange: DateBounds | null;
  resolvedBounds: DateBounds | null;
  dateField: LeadDateField;
  filteredCount: number;
  totalCount: number;
  onPresetChange: (next: LeadDatePreset) => void;
  onCustomRangeChange: (bounds: DateBounds | null) => void;
  onDateFieldChange: (next: LeadDateField) => void;
  onReset: () => void;
  className?: string;
}) {
  const pickerValue = useMemo<DateRangeValue | null>(() => {
    const active = preset === "custom" ? customRange : resolvedBounds;
    if (!active) return null;
    try {
      return {
        start: parseDate(active.startDate),
        end: parseDate(active.endDate),
      };
    } catch {
      return null;
    }
  }, [customRange, preset, resolvedBounds]);

  const isFiltered = preset !== "all" || dateField !== "created";

  return (
    <section
      aria-label="Date range filter"
      className={cx(
        "flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-separator-border bg-background-secondary-default px-4 py-2.5 shadow-xs",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="inline-flex items-center gap-1.5 text-caption-1-semibold text-text-secondary">
          <RiCalendarLine className="size-4 text-foreground-icon-secondary" aria-hidden />
          <span>Date Filter</span>
        </span>

        <div className="overflow-x-auto">
          <SegmentedControl
            aria-label="Quick date range presets"
            selectedKeys={preset === "custom" || preset === "last_month" ? [] : [preset]}
            onSelectionChange={(keys) => {
              const first = Array.from(keys)[0];
              if (first) onPresetChange(String(first) as LeadDatePreset);
            }}
          >
            {PRESETS.map((p) => (
              <SegmentedControlItem key={p.key} id={p.key}>
                {p.label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>

        <DateRangePicker
          aria-label="Custom date range"
          value={pickerValue}
          onChange={(range) => {
            if (!range) {
              onPresetChange("all");
              onCustomRangeChange(null);
              return;
            }
            onCustomRangeChange({
              startDate: range.start.toString(),
              endDate: range.end.toString(),
            });
            onPresetChange("custom");
          }}
        />

        <Select
          aria-label="Date column to filter by"
          size="sm"
          selectedKey={dateField}
          onSelectionChange={(key) => {
            if (key) onDateFieldChange(String(key) as LeadDateField);
          }}
        >
          <SelectItem key="created" id="created">
            Inquiry Date
          </SelectItem>
          <SelectItem key="visit" id="visit">
            Site Visit Date
          </SelectItem>
        </Select>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {resolvedBounds && (
          <span className="text-caption-1-regular text-text-tertiary tabular-nums">
            {resolvedBounds.startDate === resolvedBounds.endDate
              ? formatLeadDateShort(resolvedBounds.startDate)
              : `${formatLeadDateShort(resolvedBounds.startDate)} – ${formatLeadDateShort(resolvedBounds.endDate)}`}
          </span>
        )}
        <Chip variant="subtle" color={isFiltered ? "blue" : "neutral"} className="tabular-nums">
          {filteredCount} of {totalCount} leads
        </Chip>
        {isFiltered && (
          <Button
            variant="ghost"
            size="small"
            leadingIcon={RiFilterOffLine}
            onClick={onReset}
          >
            Reset
          </Button>
        )}
      </div>
    </section>
  );
}
