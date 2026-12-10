"use client";

import { useMemo, useRef, useState } from "react";
import { RiMailLine, RiPhoneLine } from "@remixicon/react";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { SearchField } from "@/components/base/search-field/search-field";
import { ScrollFade, useScrollFade } from "@/components/foundations/scroll-fade/scroll-fade";
import { matchesLeadQuery, STAGE_CONFIG, type Lead } from "@/data/crm-data";
import { useDismissOnOutsidePress } from "@/utils/use-dismiss-on-outside-press";

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)[0]
      ?.slice(0, 2)
      .toUpperCase() ?? "LD"
  );
}

export function LeadSearchBar({
  leads,
  onSelectLead,
}: {
  leads: Lead[];
  onSelectLead: (lead: Lead) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const fade = useScrollFade();

  useDismissOnOutsidePress(open, () => setOpen(false), [containerRef]);

  const trimmed = query.trim();
  const matches = useMemo(() => {
    if (!trimmed) return [];
    return leads.filter((lead) => matchesLeadQuery(lead, trimmed)).slice(0, 8);
  }, [leads, trimmed]);

  const showDropdown = open && trimmed.length > 0;

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1">
      <SearchField
        aria-label="Search leads by name, phone number, or email"
        placeholder="Search lead by name, phone number, or email…"
        value={query}
        onChange={(next) => {
          setQuery(next);
          setOpen(next.trim().length > 0);
        }}
        onFocus={() => {
          if (trimmed.length > 0) setOpen(true);
        }}
        onClear={() => {
          setQuery("");
          setOpen(false);
        }}
        onSubmit={() => {
          if (matches.length > 0) {
            onSelectLead(matches[0]);
            setOpen(false);
          }
        }}
      />

      {showDropdown && (
        <div
          role="listbox"
          aria-label="Matching leads"
          className="absolute start-0 top-full z-40 mt-2 w-full overflow-hidden rounded-2xl border border-border-button-default bg-background-secondary-default p-1.5 shadow-lg"
        >
          {matches.length === 0 ? (
            <div className="px-3 py-4 text-center text-caption-1-regular text-text-tertiary">
              No assigned leads match &ldquo;{trimmed}&rdquo;.
            </div>
          ) : (
            <div className="relative">
              <div
                onScroll={fade.onScroll}
                className="flex max-h-80 flex-col gap-1 overflow-y-auto"
              >
                {matches.map((lead) => {
                  const stageMeta = STAGE_CONFIG[lead.stage];
                  return (
                    <button
                      key={lead.id}
                      type="button"
                      role="option"
                      aria-selected={false}
                      onClick={() => {
                        onSelectLead(lead);
                        setOpen(false);
                      }}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-start transition-colors hover:bg-background-primary-hover focus-visible:bg-background-primary-hover focus-visible:outline-none"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar
                          size="sm"
                          color={lead.avatarColor}
                          initials={getInitials(lead.name)}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-body-medium text-text-primary">
                              {lead.name}
                            </span>
                            <span className="text-caption-1-regular text-text-tertiary">
                              {lead.project}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-caption-1-regular text-text-tertiary">
                            <span dir="ltr" className="inline-flex items-center gap-1">
                              <RiPhoneLine className="size-3.5 shrink-0" aria-hidden />
                              {lead.phone}
                            </span>
                            <span dir="ltr" className="inline-flex items-center gap-1 truncate">
                              <RiMailLine className="size-3.5 shrink-0" aria-hidden />
                              {lead.email}
                            </span>
                          </div>
                        </div>
                      </div>

                      <Chip variant="bold" color={stageMeta.chipColor}>
                        {stageMeta.label}
                      </Chip>
                    </button>
                  );
                })}
              </div>
              <ScrollFade progress={fade.progress} surfaceClassName="from-background-secondary-default" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
