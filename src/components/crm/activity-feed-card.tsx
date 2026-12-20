"use client";

import {
  RiCheckLine,
  RiMapPinLine,
  RiMessage2Line,
  RiPhoneLine,
  RiTimeLine,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { SourceLogo } from "@/components/crm/source-badge";
import type { FollowUpReminder } from "@/data/crm-data";
import { cx } from "@/utils/cx";

const REMINDER_META: Record<
  FollowUpReminder["type"],
  { icon: typeof RiPhoneLine; circleClass: string; iconClass: string }
> = {
  call: {
    icon: RiPhoneLine,
    circleClass: "bg-status-blue-background",
    iconClass: "text-status-blue-text",
  },
  callback: {
    icon: RiTimeLine,
    circleClass: "bg-status-rose-background",
    iconClass: "text-status-rose-text",
  },
  "site-visit": {
    icon: RiMapPinLine,
    circleClass: "bg-status-orange-background",
    iconClass: "text-status-orange-text",
  },
  whatsapp: {
    icon: RiMessage2Line,
    circleClass: "bg-status-lime-background",
    iconClass: "text-status-lime-text",
  },
};

export function ActivityFeedCard({
  reminders,
  onSelectLeadId,
  onToggleComplete,
  className,
}: {
  reminders: FollowUpReminder[];
  onSelectLeadId?: (leadId: string) => void;
  onToggleComplete?: (reminderId: string) => void;
  className?: string;
}) {
  const pendingCount = reminders.filter((r) => !r.completed && (r.dueLabel === "Overdue" || r.dueLabel === "Today")).length;

  return (
    <section
      className={cx(
        "flex flex-col gap-4 rounded-2xl border border-separator-border bg-background-secondary-default p-4 shadow-xs",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-headline-medium text-text-primary">Follow-up Reminders</h2>
          <p className="text-caption-1-regular text-text-tertiary">
            Calls, callbacks &amp; scheduled site visits requiring action
          </p>
        </div>
        <Chip variant="bold" color={pendingCount > 0 ? "rose" : "lime"}>
          {pendingCount} due / overdue
        </Chip>
      </div>

      <div className="flex flex-col gap-2">
        {reminders.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-separator-border bg-background-primary-default px-4 py-8 text-center">
            <span className="flex size-10 items-center justify-center rounded-full bg-status-lime-background text-status-lime-text">
              <RiCheckLine className="size-5" aria-hidden />
            </span>
            <p className="text-body-medium text-text-primary">All caught up</p>
            <p className="max-w-sm text-caption-1-regular text-text-tertiary">
              No pending callbacks or follow-ups right now. Open any lead to schedule the next call or site visit.
            </p>
          </div>
        ) : (
          reminders.map((reminder) => {
          const meta = REMINDER_META[reminder.type];
          const Icon = meta.icon;

          return (
            <div
              key={reminder.id}
              className={cx(
                "flex w-full items-center justify-between gap-3 rounded-xl bg-background-primary-default p-3 transition-colors hover:bg-background-primary-hover",
                reminder.completed && "opacity-55",
              )}
            >
              <button
                type="button"
                onClick={() => onSelectLeadId?.(reminder.leadId)}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              >
                <span
                  className={cx(
                    "flex size-9 shrink-0 items-center justify-center rounded-full",
                    meta.circleClass,
                  )}
                >
                  <Icon className={cx("size-4", meta.iconClass)} aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className={cx("truncate text-body-medium text-text-primary", reminder.completed && "line-through")}>
                    {reminder.title}
                  </p>
                  <p className="flex items-center gap-1 truncate text-caption-1-regular text-text-tertiary">
                    <span className="truncate">{reminder.leadName} ({reminder.project},</span>
                    <span className="inline-flex shrink-0 items-center gap-1">
                      <SourceLogo source={reminder.source} size="xs" />
                      <span>{reminder.source})</span>
                    </span>
                  </p>
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-2">
                <div className="hidden flex-col items-end gap-0.5 sm:flex">
                  <Chip
                    variant="caption"
                    color={
                      reminder.completed
                        ? "lime"
                        : reminder.dueLabel === "Overdue"
                          ? "rose"
                          : reminder.dueLabel === "Today"
                            ? "orange"
                            : "neutral"
                    }
                  >
                    {reminder.completed ? "Done" : reminder.dueLabel}
                  </Chip>
                  <span className="text-caption-1-regular text-text-tertiary">{reminder.time}</span>
                </div>
                {onToggleComplete && (
                  <Button
                    iconOnly
                    size="small"
                    variant={reminder.completed ? "secondary" : "ghost"}
                    leadingIcon={RiCheckLine}
                    aria-label={reminder.completed ? `Reopen ${reminder.title}` : `Mark ${reminder.title} done`}
                    title={reminder.completed ? "Reopen" : "Mark done"}
                    onClick={() => onToggleComplete(reminder.id)}
                  />
                )}
              </div>
            </div>
          );
        })
        )}
      </div>
    </section>
  );
}
