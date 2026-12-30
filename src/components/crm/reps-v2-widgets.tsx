"use client";

import {
  RiCheckboxCircleLine,
  RiFireLine,
  RiFlashlightLine,
  RiGroupLine,
  RiUserUnfollowLine,
} from "@remixicon/react";
import { StatCards, type Stat } from "@/components/application/dashboard/stat-cards";
import { Chip } from "@/components/base/badges/chip";
import { Switch } from "@/components/base/switch/switch";
import { cx } from "@/utils/cx";
import {
  firstName,
  formatIN,
  type ComputedRepsSummary,
} from "./reps-v2-helpers";

/* ───────────────────── Desktop BoardUI Stat Cards ───────────────────── */

export function RepsStatStrip({
  summary,
  onFilterActive,
  onViewUnassigned,
}: {
  summary: ComputedRepsSummary;
  onFilterActive?: () => void;
  onViewUnassigned?: () => void;
}) {
  const {
    activeCount,
    totalReps,
    inactiveCount,
    roundRobinCount,
    unassignedCount,
    totalHotQualified,
    totalBooked,
  } = summary;

  const stats: Stat[] = [
    {
      icon: RiGroupLine,
      label: "Active reps",
      value: `${activeCount} / ${totalReps}`,
      delta: `${activeCount} active`,
      deltaColor: activeCount > 0 ? "lime" : "neutral",
      tone: "blue",
      caption: `${roundRobinCount} in round-robin · ${inactiveCount} inactive`,
      hint: "Sales representatives who can log in. Only Active reps with Round-Robin turned on receive auto-assigned leads.",
      onClick: onFilterActive,
    },
    {
      icon: RiUserUnfollowLine,
      label: "Unassigned",
      value: formatIN(unassignedCount),
      delta: unassignedCount > 0 ? "Needs rep" : "Clear",
      deltaColor: unassignedCount > 0 ? "rose" : "lime",
      tone: "orange",
      caption: "Waiting for a rep",
      hint: "Leads not currently owned by any active sales representative.",
      onClick: onViewUnassigned,
    },
    {
      icon: RiFireLine,
      label: "Hot / qualified",
      value: formatIN(totalHotQualified),
      delta: totalHotQualified > 0 ? "Priority" : "None",
      deltaColor: totalHotQualified > 0 ? "lime" : "neutral",
      tone: "purple",
      caption: "Across all reps",
      hint: "Sum of leads marked Hot qualification or Qualified stage across all reps.",
    },
    {
      icon: RiCheckboxCircleLine,
      label: "Booked",
      value: formatIN(totalBooked),
      delta: totalBooked > 0 ? `${formatIN(totalBooked)} closed` : "0 booked",
      deltaColor: totalBooked > 0 ? "lime" : "neutral",
      tone: "emerald",
      caption: totalBooked === 0 ? "No bookings yet" : "Across all reps",
      hint: "Total leads in Booked stage across all sales representatives.",
    },
  ];

  return (
    <div className="hidden lg:block">
      <StatCards variant="footer" stats={stats} />
    </div>
  );
}

/* ───────────────────── Mobile 3-Tile Summary Row ───────────────────── */

export function RepsMobileSummary({ summary }: { summary: ComputedRepsSummary }) {
  return (
    <div className="grid grid-cols-3 gap-2.5 lg:hidden">
      <div className="flex flex-col gap-0.5 rounded-2xl border border-separator-border bg-background-secondary-default px-3 py-2.5">
        <span className="text-caption-2-medium text-text-secondary">Active</span>
        <p className="text-title-3-bold tabular-nums text-text-primary">
          {summary.activeCount}/{summary.totalReps}
        </p>
      </div>

      <div className="flex flex-col gap-0.5 rounded-2xl border border-status-orange-text/25 bg-status-orange-background/45 px-3 py-2.5">
        <span className="text-caption-2-medium text-status-orange-text">Unassigned</span>
        <p className="text-title-3-bold tabular-nums text-status-orange-text">
          {formatIN(summary.unassignedCount)}
        </p>
      </div>

      <div className="flex flex-col gap-0.5 rounded-2xl border border-status-cyan-text/25 bg-status-cyan-background/45 px-3 py-2.5">
        <span className="text-caption-2-medium text-status-cyan-text">Hot / qual.</span>
        <p className="text-title-3-bold tabular-nums text-status-cyan-text">
          {formatIN(summary.totalHotQualified)}
        </p>
      </div>
    </div>
  );
}

/* ───────────────────── Auto-assign Mobile Card ───────────────────── */

export function AutoAssignMobileCard({
  enabled,
  disabled,
  roundRobinCount,
  onToggle,
}: {
  enabled: boolean;
  disabled: boolean;
  roundRobinCount: number;
  onToggle: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-status-blue-text/25 bg-status-blue-background/35 px-3.5 py-3 lg:hidden">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-status-blue-background text-status-blue-text">
          <RiFlashlightLine className="size-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-body-semibold text-text-primary">Auto-assign</span>
            <Chip variant="caption" color={enabled ? "blue" : "neutral"} className="rounded-md px-1.5 py-0.5">
              {enabled ? "On" : "Off"}
            </Chip>
          </div>
          <p className="truncate text-caption-2-regular text-text-secondary">
            {`${roundRobinCount} active ${roundRobinCount === 1 ? "rep" : "reps"} in round-robin`}
          </p>
        </div>
      </div>

      <Switch
        aria-label="Toggle automatic assignment for incoming leads"
        isSelected={enabled}
        isDisabled={disabled}
        onChange={onToggle}
      />
    </div>
  );
}

/* ───────────────────── Desktop Right Column ───────────────────── */

export function RepsRightRail({
  summary,
  autoAssignEnabled,
  togglingRouting,
  onToggleAutoAssign,
}: {
  summary: ComputedRepsSummary;
  autoAssignEnabled?: boolean;
  togglingRouting: boolean;
  onToggleAutoAssign?: (enabled: boolean) => void;
}) {
  const showAutoAssign =
    Boolean(onToggleAutoAssign) && typeof autoAssignEnabled === "boolean";

  return (
    <aside className="hidden items-start gap-4 lg:grid lg:max-[1359px]:grid-cols-2 min-[1360px]:grid-cols-1 min-[1360px]:items-stretch">
      {/* 1. Auto-assign card */}
      {showAutoAssign && (
        <div className="flex flex-col gap-3 rounded-[20px] border border-status-blue-text/25 bg-status-blue-background/35 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <RiFlashlightLine className="size-4 shrink-0 text-status-blue-text" aria-hidden />
              <h3 className="text-body-semibold text-text-primary">Auto-assign</h3>
            </div>
            <Chip
              variant="caption"
              color={autoAssignEnabled ? "blue" : "neutral"}
              className="rounded-md px-2 py-0.5"
            >
              {autoAssignEnabled ? "On" : "Off"}
            </Chip>
          </div>

          <p className="text-caption-1-regular text-text-secondary">
            {`New leads are shared evenly across ${summary.roundRobinCount} active ${summary.roundRobinCount === 1 ? "rep" : "reps"} with Round-Robin enabled.`}
          </p>

          <div className="pt-0.5">
            <Switch
              aria-label="Toggle automatic assignment for incoming leads"
              isSelected={autoAssignEnabled}
              isDisabled={togglingRouting}
              onChange={onToggleAutoAssign}
            >
              <span className="text-body-medium text-text-primary">Incoming leads</span>
            </Switch>
          </div>
        </div>
      )}

      {/* 2. Workload by rep card */}
      <div className="flex flex-col gap-3 rounded-[20px] border border-border-button-default bg-background-primary-default p-4">
        <h3 className="text-body-semibold text-text-primary">Workload by rep</h3>

        {summary.workloadSorted.length === 0 ? (
          <p className="text-caption-1-regular text-text-tertiary">No reps yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {summary.workloadSorted.map((row) => (
              <li
                key={row.rep.id}
                className="grid grid-cols-[74px_minmax(0,1fr)_auto] items-center gap-2.5"
              >
                <span className="truncate text-caption-1-medium text-text-secondary">
                  {firstName(row.rep.name)}
                </span>
                <span
                  aria-hidden
                  className="h-2 w-full overflow-hidden rounded-full bg-border-button-default"
                >
                  <span
                    className={cx(
                      "block h-full rounded-full transition-[width] duration-300",
                      row.rep.isActive ? "bg-accent-600" : "bg-text-tertiary",
                    )}
                    style={{ width: `${row.loadPct}%` }}
                  />
                </span>
                <span className="min-w-[2.25rem] text-end text-caption-1-semibold tabular-nums text-text-primary">
                  {formatIN(row.assigned)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
