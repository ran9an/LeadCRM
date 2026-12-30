"use client";

import {
  RiCloseLine,
  RiEyeLine,
  RiMailLine,
} from "@remixicon/react";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Drawer } from "@/components/base/drawer/drawer";
import { Switch } from "@/components/base/switch/switch";
import { cx } from "@/utils/cx";
import { RepActionsMenu } from "./rep-actions-menu";
import { formatIN, type ComputedRepRow } from "./reps-v2-helpers";

export interface RepDetailSheetProps {
  row: ComputedRepRow | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  togglingRepId: string | null;
  togglingRoundRobinId: string | null;
  onToggleActive: (row: ComputedRepRow, nextActive: boolean) => void;
  onToggleRoundRobin: (row: ComputedRepRow, nextEnabled: boolean) => void;
  onViewLeads: (repId: string) => void;
  onEditRep: (row: ComputedRepRow) => void;
  onResetPassword?: (row: ComputedRepRow) => void;
  onPauseUnassign?: (row: ComputedRepRow) => void;
  onDeleteRep?: (row: ComputedRepRow) => void;
}

export function RepDetailSheet({
  row,
  isOpen,
  onOpenChange,
  togglingRepId,
  togglingRoundRobinId,
  onToggleActive,
  onToggleRoundRobin,
  onViewLeads,
  onEditRep,
  onResetPassword,
  onPauseUnassign,
  onDeleteRep,
}: RepDetailSheetProps) {
  return (
    <Drawer
      isOpen={isOpen && Boolean(row)}
      onOpenChange={onOpenChange}
      placement="bottom"
      aria-label={row ? `${row.rep.name} details` : "Sales rep details"}
      overlayClassName="p-0 sm:p-0"
      className="rounded-b-none rounded-t-[28px] border-x-0 border-b-0 bg-background-primary-default pb-5 pt-2.5"
    >
      {({ close }) =>
        row && (
          <div className="flex flex-col gap-4 px-5">
            {/* Drag handle */}
            <div className="flex justify-center" aria-hidden>
              <span className="h-1 w-10 rounded-full bg-border-button-hover" />
            </div>

            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar
                  size="lg"
                  src={row.rep.avatarUrl}
                  color={row.rep.avatarColor}
                  initials={row.rep.initials}
                  className="size-[52px] text-headline-semibold"
                />
                <div className="min-w-0">
                  <h2 className="truncate text-title-3-bold text-text-primary">
                    {row.rep.name}
                  </h2>
                  <p className="flex min-w-0 items-center gap-1.5 text-caption-1-regular text-text-secondary">
                    <RiMailLine className="size-3.5 shrink-0" aria-hidden />
                    <span dir="ltr" className="truncate">{row.rep.email}</span>
                  </p>
                </div>
              </div>

              <Button
                variant="secondary"
                size="medium"
                iconOnly
                leadingIcon={RiCloseLine}
                aria-label="Close"
                onClick={close}
                className="size-11 shrink-0 rounded-xl p-0"
              />
            </div>

            {/* Dual Status Toggle Cards */}
            <div className="flex flex-col gap-2">
              <div
                className={cx(
                  "flex items-center justify-between gap-3 rounded-2xl px-4 py-3",
                  row.rep.isActive
                    ? "bg-status-lime-background/55"
                    : "bg-background-secondary-default",
                )}
              >
                <div className="min-w-0">
                  <p
                    className={cx(
                      "text-body-semibold",
                      row.rep.isActive ? "text-status-lime-text" : "text-text-primary",
                    )}
                  >
                    {row.rep.isActive ? "Active" : "Inactive"}
                  </p>
                  <p
                    className={cx(
                      "text-caption-1-regular",
                      row.rep.isActive ? "text-status-lime-text/90" : "text-text-secondary",
                    )}
                  >
                    {row.rep.isActive ? "Can sign in to CRM" : "Login access blocked"}
                  </p>
                </div>
                <Switch
                  aria-label={`${row.rep.name} active account status`}
                  isSelected={row.rep.isActive}
                  isDisabled={togglingRepId === row.rep.id}
                  onChange={(selected) => onToggleActive(row, selected)}
                />
              </div>

              <div
                className={cx(
                  "flex items-center justify-between gap-3 rounded-2xl px-4 py-3",
                  row.rep.isActive && row.rep.roundRobinEnabled
                    ? "bg-status-blue-background/45"
                    : "bg-background-secondary-default",
                )}
              >
                <div className="min-w-0">
                  <p
                    className={cx(
                      "text-body-semibold",
                      row.rep.isActive && row.rep.roundRobinEnabled
                        ? "text-status-blue-text"
                        : "text-text-primary",
                    )}
                  >
                    {`Round-Robin · ${row.rep.roundRobinEnabled ? "On" : "Off"}`}
                  </p>
                  <p
                    className={cx(
                      "text-caption-1-regular",
                      row.rep.isActive && row.rep.roundRobinEnabled
                        ? "text-status-blue-text/90"
                        : "text-text-secondary",
                    )}
                  >
                    {!row.rep.isActive
                      ? "Account inactive — won't receive leads"
                      : row.rep.roundRobinEnabled
                        ? "Receiving auto-assigned leads"
                        : "Skipped by round-robin (can still log in)"}
                  </p>
                </div>
                <Switch
                  aria-label={`${row.rep.name} round-robin lead assignment`}
                  isSelected={row.rep.roundRobinEnabled}
                  isDisabled={togglingRoundRobinId === row.rep.id}
                  onChange={(selected) => onToggleRoundRobin(row, selected)}
                />
              </div>
            </div>

            {/* 2×2 Metric Tiles */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl border border-separator-border bg-background-secondary-default p-3.5">
                <p className="text-caption-1-regular text-text-secondary">Assigned</p>
                <p className="mt-0.5 text-title-2-bold tabular-nums text-text-primary">
                  {formatIN(row.assigned)}
                </p>
              </div>
              <div className="rounded-2xl border border-separator-border bg-background-secondary-default p-3.5">
                <p className="text-caption-1-regular text-text-secondary">Hot / qualified</p>
                <p className="mt-0.5 text-title-2-bold tabular-nums text-text-primary">
                  {formatIN(row.hotQualified)}
                </p>
              </div>
              <div className="rounded-2xl border border-separator-border bg-background-secondary-default p-3.5">
                <p className="text-caption-1-regular text-text-secondary">Visits</p>
                <p className="mt-0.5 text-title-2-bold tabular-nums text-text-primary">
                  {row.visitsText}
                </p>
              </div>
              <div className="rounded-2xl border border-separator-border bg-background-secondary-default p-3.5">
                <p className="text-caption-1-regular text-text-secondary">Booked</p>
                <p className="mt-0.5 text-title-2-bold tabular-nums text-text-primary">
                  {formatIN(row.booked)}
                </p>
              </div>
            </div>

            {/* Projects */}
            <div className="flex flex-col gap-2">
              <p className="text-caption-1-semibold uppercase tracking-[0.05em] text-text-secondary">
                Projects
              </p>
              {row.rep.assignedProjects.length === 0 ? (
                <p className="text-caption-1-regular text-text-tertiary">
                  No projects assigned
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {row.rep.assignedProjects.map((proj) => (
                    <Chip key={proj} variant="caption" color="soft" className="rounded-lg px-2.5 py-1">
                      {proj}
                    </Chip>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="flex items-center gap-2.5 pt-1">
              <Button
                variant="primary"
                size="medium"
                leadingIcon={RiEyeLine}
                onClick={() => {
                  close();
                  onViewLeads(row.rep.id);
                }}
                className="h-12 flex-1 rounded-xl"
              >
                {`View leads (${formatIN(row.assigned)})`}
              </Button>
              <RepActionsMenu
                row={row}
                busy={
                  togglingRepId === row.rep.id ||
                  togglingRoundRobinId === row.rep.id
                }
                placement="top end"
                onViewLeads={onViewLeads}
                onEditRep={onEditRep}
                onResetPassword={onResetPassword}
                onToggleActive={onToggleActive}
                onToggleRoundRobin={onToggleRoundRobin}
                onPauseUnassign={onPauseUnassign}
                onDeleteRep={onDeleteRep}
                onAfterAction={close}
                triggerClassName="size-12 shrink-0 rounded-xl"
              />
            </div>
          </div>
        )
      }
    </Drawer>
  );
}
