"use client";

import { useMemo, useState } from "react";
import { RiRefreshLine, RiSearchLine } from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { InputBase } from "@/components/base/input/input";
import { PillTab, PillTabList } from "@/components/base/tabs/pill-tab";
import { SourceChip } from "@/components/crm/source-badge";
import type { WebhookEvent } from "@/data/crm-data";
import { STATUS_COLOR } from "./settings-shared";

type LogFilter = "all" | WebhookEvent["status"];

export function SettingsWebhookLogsTab({
  events,
  onRefresh,
}: {
  events: WebhookEvent[];
  onRefresh: () => Promise<void>;
}) {
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<LogFilter>("all");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    let created = 0;
    let deduplicated = 0;
    let error = 0;
    for (const evt of events) {
      if (evt.status === "created") created += 1;
      else if (evt.status === "deduplicated") deduplicated += 1;
      else if (evt.status === "error") error += 1;
    }
    return { all: events.length, created, deduplicated, error };
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((evt) => {
      if (statusFilter !== "all" && evt.status !== statusFilter) return false;
      if (!q) return true;
      return (
        evt.leadName.toLowerCase().includes(q) ||
        evt.phone.toLowerCase().includes(q) ||
        evt.source.toLowerCase().includes(q) ||
        evt.project.toLowerCase().includes(q) ||
        evt.message.toLowerCase().includes(q)
      );
    });
  }, [events, statusFilter, query]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <PillTabList aria-label="Filter webhook logs by status">
          <PillTab
            variant="gray"
            isSelected={statusFilter === "all"}
            onSelect={() => setStatusFilter("all")}
          >
            All ({counts.all})
          </PillTab>
          <PillTab
            variant="gray"
            isSelected={statusFilter === "created"}
            onSelect={() => setStatusFilter("created")}
          >
            Created ({counts.created})
          </PillTab>
          <PillTab
            variant="gray"
            isSelected={statusFilter === "deduplicated"}
            onSelect={() => setStatusFilter("deduplicated")}
          >
            Deduplicated ({counts.deduplicated})
          </PillTab>
          <PillTab
            variant="gray"
            isSelected={statusFilter === "error"}
            onSelect={() => setStatusFilter("error")}
          >
            Errors ({counts.error})
          </PillTab>
        </PillTabList>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <InputBase
            aria-label="Search webhook logs"
            placeholder="Search name, phone, source…"
            leadingIcon={RiSearchLine}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            fieldClassName="w-full sm:w-56 rounded-full bg-background-secondary-default"
          />
          <Button
            variant="secondary"
            size="small"
            leadingIcon={RiRefreshLine}
            disabled={refreshing}
            onClick={handleRefresh}
          >
            {refreshing ? "Refreshing…" : "Refresh"}
          </Button>
        </div>
      </div>

      {filteredEvents.length === 0 ? (
        <div className="rounded-2xl border border-separator-border bg-background-secondary-default p-8 text-center text-caption-1-regular text-text-tertiary">
          {events.length === 0
            ? "No webhook events recorded yet. Once you connect a source or click Run Endpoint Test in Connections, live deliveries appear here."
            : "No webhook events match your current filter."}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filteredEvents.map((evt) => (
            <div
              key={evt.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-separator-border bg-background-secondary-default px-3.5 py-2.5"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <Chip variant="bold" color={STATUS_COLOR[evt.status]}>
                  {evt.status}
                </Chip>
                <span className="text-body-medium text-text-primary">
                  {evt.leadName || "(No Name)"}
                </span>
                <span
                  dir="ltr"
                  className="text-caption-1-regular text-text-tertiary"
                >
                  {evt.phone}
                </span>
                <SourceChip source={evt.source} />
                <span className="text-caption-1-regular text-text-secondary">
                  {evt.project}
                </span>
              </div>
              <div className="flex min-w-0 flex-wrap items-center gap-2 text-caption-1-regular text-text-tertiary">
                <span className="max-w-full truncate sm:max-w-xs">
                  {evt.message}
                </span>
                <span className="shrink-0 tabular-nums">
                  {new Date(evt.createdAt).toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
