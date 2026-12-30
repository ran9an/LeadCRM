"use client";

import {
  RiArrowRightSLine,
} from "@remixicon/react";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { SearchField } from "@/components/base/search-field/search-field";
import { Switch } from "@/components/base/switch/switch";
import { cx } from "@/utils/cx";
import { RepActionsMenu } from "./rep-actions-menu";
import {
  formatIN,
  type ComputedRepRow,
  type ComputedRepsSummary,
} from "./reps-v2-helpers";

export type RepStatusFilter = "all" | "active" | "inactive";

const TABLE_GRID =
  "grid min-w-[740px] grid-cols-[minmax(180px,1.4fr)_70px_96px_108px_48px_54px_54px_56px] items-center gap-2 px-4";

export function RepsDesktopTable({
  summary,
  rows,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchChange,
  togglingRepId,
  togglingRoundRobinId,
  onToggleActive,
  onToggleRoundRobin,
  onViewLeads,
  onEditRep,
  onResetPassword,
  onPauseUnassign,
  onDeleteRep,
}: {
  summary: ComputedRepsSummary;
  rows: ComputedRepRow[];
  statusFilter: RepStatusFilter;
  onStatusFilterChange: (filter: RepStatusFilter) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  togglingRepId: string | null;
  togglingRoundRobinId: string | null;
  onToggleActive: (row: ComputedRepRow, nextActive: boolean) => void;
  onToggleRoundRobin: (row: ComputedRepRow, nextEnabled: boolean) => void;
  onViewLeads: (repId: string) => void;
  onEditRep: (row: ComputedRepRow) => void;
  onResetPassword?: (row: ComputedRepRow) => void;
  onPauseUnassign?: (row: ComputedRepRow) => void;
  onDeleteRep?: (row: ComputedRepRow) => void;
}) {
  const tabs: { id: RepStatusFilter; label: string; count: number }[] = [
    { id: "all", label: "All", count: summary.totalReps },
    { id: "active", label: "Active", count: summary.activeCount },
    { id: "inactive", label: "Inactive", count: summary.inactiveCount },
  ];

  return (
    <div className="hidden overflow-hidden rounded-[20px] border border-border-button-default bg-background-primary-default lg:flex lg:flex-col">
      {/* Toolbar (60px) */}
      <div className="flex min-h-[60px] flex-wrap items-center justify-between gap-3 border-b border-separator-border px-4">
        <div role="tablist" aria-label="Filter sales reps by status" className="flex items-center gap-5 self-stretch">
          {tabs.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onStatusFilterChange(tab.id)}
                className={cx(
                  "-mb-px inline-flex h-full min-h-[44px] cursor-pointer items-center border-b-2 px-0.5 text-body-regular transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus-ring",
                  active
                    ? "border-accent-600 text-body-semibold text-text-primary"
                    : "border-transparent text-text-secondary hover:text-text-primary",
                )}
              >
                {`${tab.label} (${tab.count})`}
              </button>
            );
          })}
        </div>

        <SearchField
          aria-label="Search reps"
          placeholder="Search reps…"
          size="small"
          value={searchQuery}
          onChange={onSearchChange}
          className="w-56"
        />
      </div>

      {/* Horizontal-scroll safe table wrapper */}
      <div className="overflow-x-auto">
        <div role="table" aria-label="Sales representatives table" className="w-full">
          {/* Header Row (40px) */}
          <div role="rowgroup">
            <div
              role="row"
              className={cx(
                TABLE_GRID,
                "h-10 bg-background-secondary-default text-caption-2-semibold uppercase tracking-[0.05em] text-text-secondary",
              )}
            >
              <div role="columnheader">Rep</div>
              <div role="columnheader">Active</div>
              <div role="columnheader">Round-Robin</div>
              <div role="columnheader">Assigned</div>
              <div role="columnheader" className="text-center">Hot</div>
              <div role="columnheader" className="text-center">Visits</div>
              <div role="columnheader" className="text-center">Booked</div>
              <div role="columnheader" className="text-end">Actions</div>
            </div>
          </div>

          {/* Body Rows */}
          <div role="rowgroup">
            {rows.length === 0 ? (
              <div role="row" className="border-t border-separator-border px-4 py-12 text-center">
                <div role="cell" className="text-body-regular text-text-tertiary">
                  No reps in this filter
                </div>
              </div>
            ) : (
              rows.map((row) => (
                <div
                  key={row.rep.id}
                  role="row"
                  className={cx(
                    TABLE_GRID,
                    "min-h-[68px] border-t border-separator-border py-2.5 transition-colors hover:bg-background-secondary-default/45",
                  )}
                >
                  {/* Rep */}
                  <div role="cell" className="flex min-w-0 items-center gap-3">
                    <Avatar
                      size="lg"
                      src={row.rep.avatarUrl}
                      color={row.rep.avatarColor}
                      initials={row.rep.initials}
                      className="size-10 text-body-semibold"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-body-semibold text-text-primary">
                        {row.rep.name}
                      </p>
                      <p dir="ltr" className="truncate text-caption-1-regular text-text-secondary">
                        {row.rep.email}
                      </p>
                    </div>
                  </div>

                  {/* Active (login access) */}
                  <div role="cell" className="flex items-center">
                    <Switch
                      aria-label={`${row.rep.name} active account status`}
                      isSelected={row.rep.isActive}
                      isDisabled={togglingRepId === row.rep.id}
                      onChange={(selected) => onToggleActive(row, selected)}
                    />
                  </div>

                  {/* Round-Robin lead eligibility */}
                  <div
                    role="cell"
                    className={cx(
                      "flex items-center",
                      !row.rep.isActive && "opacity-55",
                    )}
                    title={
                      row.rep.isActive
                        ? row.rep.roundRobinEnabled
                          ? "Receiving round-robin leads"
                          : "Excluded from round-robin leads (can still log in)"
                        : "Account inactive — won't receive leads until activated"
                    }
                  >
                    <Switch
                      aria-label={`${row.rep.name} round-robin lead assignment`}
                      isSelected={row.rep.roundRobinEnabled}
                      isDisabled={togglingRoundRobinId === row.rep.id}
                      onChange={(selected) => onToggleRoundRobin(row, selected)}
                    />
                  </div>

                  {/* Assigned + 6px load bar */}
                  <div role="cell" className="flex flex-col gap-1.5 pe-2">
                    <span className="text-[15px] leading-none font-bold tabular-nums text-text-primary">
                      {formatIN(row.assigned)}
                    </span>
                    <span
                      aria-hidden
                      className="h-1.5 w-full overflow-hidden rounded-full bg-border-button-default"
                    >
                      <span
                        className={cx(
                          "block h-full rounded-full transition-[width] duration-300",
                          row.rep.isActive ? "bg-accent-600" : "bg-text-tertiary",
                        )}
                        style={{ width: `${row.loadPct}%` }}
                      />
                    </span>
                  </div>

                  {/* Hot */}
                  <div role="cell" className="text-center text-body-bold tabular-nums text-text-primary">
                    {formatIN(row.hotQualified)}
                  </div>

                  {/* Visits */}
                  <div role="cell" className="text-center text-body-regular tabular-nums text-text-secondary">
                    {row.visitsText}
                  </div>

                  {/* Booked */}
                  <div role="cell" className="text-center text-body-regular tabular-nums text-text-primary">
                    {formatIN(row.booked)}
                  </div>

                  {/* Actions */}
                  <div role="cell" className="flex items-center justify-end">
                    <RepActionsMenu
                      row={row}
                      busy={
                        togglingRepId === row.rep.id ||
                        togglingRoundRobinId === row.rep.id
                      }
                      onViewLeads={onViewLeads}
                      onEditRep={onEditRep}
                      onResetPassword={onResetPassword}
                      onToggleActive={onToggleActive}
                      onToggleRoundRobin={onToggleRoundRobin}
                      onPauseUnassign={onPauseUnassign}
                      onDeleteRep={onDeleteRep}
                      triggerClassName="size-10"
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Footer Line (48px) */}
      <div className="flex min-h-12 items-center border-t border-separator-border px-4 py-2 text-body-2-regular text-text-secondary">
        <span>
          {`Showing ${rows.length} of ${summary.totalReps} reps · ${summary.footerProjectsText}`}
        </span>
      </div>
    </div>
  );
}

/* ───────────────────── Mobile Compact Rep List ───────────────────── */

export function RepsMobileList({
  summary,
  rows,
  statusFilter,
  onStatusFilterChange,
  onSelectRep,
}: {
  summary: ComputedRepsSummary;
  rows: ComputedRepRow[];
  statusFilter: RepStatusFilter;
  onStatusFilterChange: (filter: RepStatusFilter) => void;
  onSelectRep: (row: ComputedRepRow, triggerEl: HTMLButtonElement) => void;
}) {
  const pills: { id: RepStatusFilter; label: string; count: number }[] = [
    { id: "all", label: "All", count: summary.totalReps },
    { id: "active", label: "Active", count: summary.activeCount },
    { id: "inactive", label: "Inactive", count: summary.inactiveCount },
  ];

  return (
    <div className="flex flex-col gap-3 lg:hidden">
      {/* Filter pill chips */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter reps by status">
        {pills.map((pill) => {
          const active = statusFilter === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              aria-pressed={active}
              onClick={() => onStatusFilterChange(pill.id)}
              className={cx(
                "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-caption-1-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                active
                  ? "bg-text-primary text-background-primary-default"
                  : "bg-background-tertiary-default text-text-secondary hover:text-text-primary",
              )}
            >
              <span>{pill.label}</span>
              <span className={active ? "opacity-85" : "text-text-tertiary"}>{pill.count}</span>
            </button>
          );
        })}
      </div>

      {/* Rep rows */}
      <div className="overflow-hidden rounded-[20px] border border-border-button-default bg-background-primary-default">
        {rows.length === 0 ? (
          <div className="px-4 py-10 text-center text-body-regular text-text-tertiary">
            No reps in this filter
          </div>
        ) : (
          <ul className="divide-y divide-separator-border">
            {rows.map((row) => (
              <li key={row.rep.id}>
                <button
                  type="button"
                  onClick={(e) => onSelectRep(row, e.currentTarget)}
                  className="flex min-h-[72px] w-full cursor-pointer items-center gap-3 px-3.5 py-3 text-start transition-colors hover:bg-background-secondary-default/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus-ring"
                >
                  <Avatar
                    size="lg"
                    src={row.rep.avatarUrl}
                    color={row.rep.avatarColor}
                    initials={row.rep.initials}
                    className="size-11 text-body-semibold"
                  />

                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-body-semibold text-text-primary">
                        {row.rep.name}
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {row.rep.isActive && (
                          <Chip
                            variant="caption"
                            color={row.rep.roundRobinEnabled ? "blue" : "neutral"}
                            className="rounded-md px-1.5 py-0.5"
                          >
                            {row.rep.roundRobinEnabled ? "RR On" : "RR Off"}
                          </Chip>
                        )}
                        <span
                          className={cx(
                            "inline-flex shrink-0 items-center gap-1.5 text-caption-1-semibold",
                            row.rep.isActive ? "text-status-lime-text" : "text-text-secondary",
                          )}
                        >
                          <span
                            aria-hidden
                            className={cx(
                              "size-1.5 rounded-full",
                              row.rep.isActive ? "bg-status-lime-text" : "bg-text-tertiary",
                            )}
                          />
                          {row.rep.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden
                        className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-border-button-default"
                      >
                        <span
                          className={cx(
                            "block h-full rounded-full",
                            row.rep.isActive ? "bg-accent-600" : "bg-text-tertiary",
                          )}
                          style={{ width: `${row.loadPct}%` }}
                        />
                      </span>
                      <span className="shrink-0 text-caption-1-regular tabular-nums text-text-secondary">
                        {`${formatIN(row.assigned)} leads · ${formatIN(row.hotQualified)} hot`}
                      </span>
                    </div>
                  </div>

                  <RiArrowRightSLine
                    className="size-5 shrink-0 text-foreground-icon-tertiary rtl:rotate-180"
                    aria-hidden
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
