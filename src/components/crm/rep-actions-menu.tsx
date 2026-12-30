"use client";

import { useState } from "react";
import {
  RiDeleteBinLine,
  RiEditLine,
  RiEyeLine,
  RiKey2Line,
  RiMore2Fill,
  RiPauseCircleLine,
  RiShuffleLine,
  RiUserFollowLine,
  RiUserUnfollowLine,
} from "@remixicon/react";
import {
  Dropdown,
  DropdownDivider,
  DropdownGroup,
  DropdownItem,
  DropdownPopover,
  DropdownTrigger,
} from "@/components/base/dropdown/dropdown";
import { cx } from "@/utils/cx";
import { formatIN, type ComputedRepRow } from "./reps-v2-helpers";

export interface RepActionsMenuProps {
  row: ComputedRepRow;
  busy?: boolean;
  onViewLeads: (repId: string) => void;
  onEditRep: (row: ComputedRepRow) => void;
  onResetPassword?: (row: ComputedRepRow) => void;
  onToggleActive: (row: ComputedRepRow, nextActive: boolean) => void;
  onToggleRoundRobin: (row: ComputedRepRow, nextEnabled: boolean) => void;
  onPauseUnassign?: (row: ComputedRepRow) => void;
  onDeleteRep?: (row: ComputedRepRow) => void;
  onAfterAction?: () => void;
  placement?: "bottom end" | "top end" | "bottom start" | "top start";
  triggerClassName?: string;
}

export function RepActionsMenu({
  row,
  busy = false,
  onViewLeads,
  onEditRep,
  onResetPassword,
  onToggleActive,
  onToggleRoundRobin,
  onPauseUnassign,
  onDeleteRep,
  onAfterAction,
  placement = "bottom end",
  triggerClassName,
}: RepActionsMenuProps) {
  const [open, setOpen] = useState(false);

  const run = (action: () => void) => {
    setOpen(false);
    onAfterAction?.();
    action();
  };

  return (
    <Dropdown isOpen={open} onOpenChange={setOpen}>
      <DropdownTrigger
        aria-label={`Actions for ${row.rep.name}`}
        className={cx(
          "inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border-button-default bg-background-primary-default text-foreground-icon-secondary shadow-xs transition-colors hover:border-border-button-hover hover:bg-background-primary-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
          triggerClassName,
        )}
      >
        <RiMore2Fill className="size-5" aria-hidden />
      </DropdownTrigger>

      <DropdownPopover
        placement={placement}
        variant="compact"
        aria-label={`Actions for ${row.rep.name}`}
        className="w-[236px]"
      >
        <DropdownGroup>
          <DropdownItem onSelect={() => run(() => onViewLeads(row.rep.id))}>
            <RiEyeLine className="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden />
            <span className="flex-1 text-start">View Leads</span>
            <span className="text-caption-1-medium tabular-nums text-text-tertiary">
              {formatIN(row.assigned)}
            </span>
          </DropdownItem>

          <DropdownItem onSelect={() => run(() => onEditRep(row))}>
            <RiEditLine className="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden />
            <span>Edit Profile &amp; Projects</span>
          </DropdownItem>

          {onResetPassword && (
            <DropdownItem onSelect={() => run(() => onResetPassword(row))}>
              <RiKey2Line className="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden />
              <span>Reset Password</span>
            </DropdownItem>
          )}
        </DropdownGroup>

        <DropdownDivider />

        <DropdownGroup>
          <DropdownItem
            onSelect={() => {
              if (busy) return;
              run(() => onToggleRoundRobin(row, !row.rep.roundRobinEnabled));
            }}
            className={cx(busy && "pointer-events-none opacity-60")}
          >
            <RiShuffleLine
              className={cx(
                "size-4 shrink-0",
                row.rep.roundRobinEnabled && row.rep.isActive
                  ? "text-status-blue-text"
                  : "text-foreground-icon-secondary",
              )}
              aria-hidden
            />
            <span>
              {row.rep.roundRobinEnabled
                ? "Pause Round-Robin"
                : "Enable Round-Robin"}
            </span>
          </DropdownItem>

          <DropdownItem
            onSelect={() => {
              if (busy) return;
              run(() => onToggleActive(row, !row.rep.isActive));
            }}
            className={cx(busy && "pointer-events-none opacity-60")}
          >
            {row.rep.isActive ? (
              <RiUserUnfollowLine
                className="size-4 shrink-0 text-foreground-icon-secondary"
                aria-hidden
              />
            ) : (
              <RiUserFollowLine
                className="size-4 shrink-0 text-status-lime-text"
                aria-hidden
              />
            )}
            <span>
              {row.rep.isActive ? "Deactivate Account" : "Activate Account"}
            </span>
          </DropdownItem>
        </DropdownGroup>

        {(onPauseUnassign || onDeleteRep) && (
          <>
            <DropdownDivider />
            <DropdownGroup>
              {onPauseUnassign && (
                <DropdownItem onSelect={() => run(() => onPauseUnassign(row))}>
                  <RiPauseCircleLine
                    className="size-4 shrink-0 text-status-orange-text"
                    aria-hidden
                  />
                  <span>Pause &amp; Unassign Leads</span>
                </DropdownItem>
              )}

              {onDeleteRep && (
                <DropdownItem
                  onSelect={() => run(() => onDeleteRep(row))}
                  className="text-text-error-primary hover:bg-status-rose-background/35"
                >
                  <RiDeleteBinLine
                    className="size-4 shrink-0 text-text-error-primary"
                    aria-hidden
                  />
                  <span>Delete Rep</span>
                </DropdownItem>
              )}
            </DropdownGroup>
          </>
        )}
      </DropdownPopover>
    </Dropdown>
  );
}
