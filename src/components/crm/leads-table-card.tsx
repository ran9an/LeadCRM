"use client";

import { useMemo, useState } from "react";
import {
  RiCalendarCheckLine,
  RiFileCopyLine,
  RiMapPinLine,
  RiMore2Fill,
  RiPhoneLine,
  RiRefreshLine,
  RiRepeatLine,
  RiWhatsappLine,
} from "@remixicon/react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import type { ColumnDef, PaginationState, SortingState } from "@tanstack/react-table";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import {
  Dropdown,
  DropdownGroup,
  DropdownItem,
  DropdownPopover,
  DropdownTrigger,
} from "@/components/base/dropdown/dropdown";
import { Pagination } from "@/components/base/pagination/pagination";
import { SearchField } from "@/components/base/search-field/search-field";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { Select, SelectItem } from "@/components/base/select/select";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@/components/base/table/table";
import { toast } from "@/components/base/toast/toast";
import { SourceChip } from "@/components/crm/source-badge";
import { ChevronSortDown } from "@/components/foundations/icons/chevrons";
import {
  matchesLeadQuery,
  QUALIFICATION_CONFIG,
  STAGE_CONFIG,
  VISIT_STATUS_CONFIG,
  formatLeadDateShort,
  getLeadDateEpochMs,
  type Lead,
  type LeadStage,
  type SalesRep,
} from "@/data/crm-data";
import { cx } from "@/utils/cx";

const STAGE_FILTERS: ("All" | LeadStage)[] = [
  "All",
  "New",
  "Contacted",
  "Qualified",
  "Visit Scheduled",
  "Visit Done",
  "Booked",
  "Not Interested",
];

const PAGE_SIZE_OPTIONS = [25, 50, 75, 100] as const;

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)[0]
    ?.slice(0, 2)
    .toUpperCase() ?? "LD";
}

export function LeadsTableCard({
  leads,
  stageFilter,
  onStageFilterChange,
  onSelectLead,
  onChangeStage,
  onLogCall,
  salesReps,
  repFilter = "All",
  onRepFilterChange,
  onAssignRep,
  onRefresh,
  className,
}: {
  leads: Lead[];
  stageFilter: "All" | LeadStage;
  onStageFilterChange: (stage: "All" | LeadStage) => void;
  onSelectLead: (lead: Lead) => void;
  onChangeStage: (leadId: string, nextStage: LeadStage) => void;
  onLogCall: (lead: Lead) => void;
  salesReps?: SalesRep[];
  repFilter?: string;
  onRepFilterChange?: (repId: string) => void;
  onAssignRep?: (leadId: string, repId: string) => void;
  onRefresh?: () => Promise<void> | void;
  className?: string;
}) {
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 25,
  });

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (stageFilter !== "All" && lead.stage !== stageFilter) return false;
      if (salesReps && repFilter !== "All") {
        if (repFilter === "unassigned" && lead.assignedTo && lead.assignedTo !== "unassigned") {
          return false;
        }
        if (repFilter !== "unassigned" && lead.assignedTo !== repFilter) {
          return false;
        }
      }
      if (q && !matchesLeadQuery(lead, q)) return false;
      return true;
    });
  }, [leads, search, stageFilter, salesReps, repFilter]);

  const columns = useMemo<ColumnDef<Lead>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Lead",
        cell: ({ row }) => {
          const lead = row.original;
          return (
            <button
              type="button"
              onClick={() => onSelectLead(lead)}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              <Avatar
                size="sm"
                color={lead.avatarColor}
                initials={getInitials(lead.name)}
              />
              <div className="min-w-0">
                <p className="truncate text-body-medium text-text-primary hover:underline">
                  {lead.name}
                </p>
                <p className="truncate text-caption-1-regular text-text-tertiary">
                  <span dir="ltr">{lead.phone}</span> ({lead.city})
                </p>
              </div>
            </button>
          );
        },
      },
      {
        accessorKey: "project",
        header: "Project & Plot",
        cell: ({ row }) => {
          const lead = row.original;
          return (
            <div className="min-w-0">
              <p className="truncate text-body-medium text-text-primary">{lead.project}</p>
              <p className="truncate text-caption-1-regular text-text-tertiary">
                {lead.plotSize}
              </p>
            </div>
          );
        },
      },
      {
        accessorKey: "source",
        header: "Source",
        cell: ({ row }) => {
          const lead = row.original;
          const attrSubtitle =
            lead.campaignName ||
            lead.placement ||
            (lead.campaignId ? `Campaign ${lead.campaignId}` : "");
          return (
            <div className="flex flex-col items-start gap-0.5">
              <div className="flex flex-wrap items-center gap-1">
                <SourceChip source={lead.source} />
                {(lead.repeatCount ?? 0) > 0 && (
                  <Chip
                    variant="caption"
                    color="orange"
                    className="gap-1 tabular-nums"
                    title={
                      lead.previousSources && lead.previousSources.length > 0
                        ? `Repeat lead (${lead.repeatCount} repeat ${lead.repeatCount === 1 ? "inquiry" : "inquiries"}). Earlier sources: ${lead.previousSources.join(", ")}`
                        : `Repeat lead (${lead.repeatCount} repeat ${lead.repeatCount === 1 ? "inquiry" : "inquiries"})`
                    }
                  >
                    <RiRepeatLine className="size-3 shrink-0" aria-hidden />
                    <span>
                      {(lead.repeatCount ?? 0) > 1
                        ? `Repeat ×${(lead.repeatCount ?? 0) + 1}`
                        : "Repeat"}
                    </span>
                  </Chip>
                )}
              </div>
              {attrSubtitle && (
                <span
                  title={[
                    lead.placement,
                    lead.campaignName,
                    lead.campaignId ? `Campaign ID: ${lead.campaignId}` : null,
                    lead.adId ? `Ad ID: ${lead.adId}` : null,
                  ]
                    .filter(Boolean)
                    .join(" | ")}
                  className="max-w-[160px] truncate text-caption-1-regular text-text-tertiary"
                >
                  {attrSubtitle}
                </span>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "stage",
        header: "Stage",
        cell: ({ row }) => {
          const config = STAGE_CONFIG[row.original.stage];
          return (
            <Chip variant="bold" color={config.chipColor}>
              {config.label}
            </Chip>
          );
        },
      },
      {
        accessorKey: "qualification",
        header: "Qual.",
        cell: ({ row }) => {
          const q = QUALIFICATION_CONFIG[row.original.qualification];
          return (
            <Chip variant="caption" color={q.chipColor}>
              {q.label}
            </Chip>
          );
        },
      },
      ...(salesReps && onAssignRep
        ? [
            {
              id: "assignedTo",
              header: "Assigned Rep",
              cell: ({ row }: { row: { original: Lead } }) => {
                const lead = row.original;
                const currentRepId =
                  salesReps.some((r) => r.id === lead.assignedTo)
                    ? lead.assignedTo
                    : "unassigned";
                return (
                  <div className="min-w-[155px]">
                    <Select
                      aria-label={`Assign rep for ${lead.name}`}
                      size="sm"
                      selectedKey={currentRepId}
                      renderValue={() => {
                        if (currentRepId === "unassigned") {
                          return lead.assignedRepName
                            ? `${lead.assignedRepName} (Former)`
                            : "Unassigned";
                        }
                        const rep = salesReps.find((r) => r.id === currentRepId);
                        return rep
                          ? rep.isActive
                            ? rep.name
                            : `${rep.name} (Inactive)`
                          : lead.assignedRepName
                            ? `${lead.assignedRepName} (Former)`
                            : "Unassigned";
                      }}
                      onSelectionChange={(key) => {
                        if (key) onAssignRep(lead.id, String(key));
                      }}
                    >
                      <SelectItem key="unassigned" id="unassigned">
                        Unassigned
                      </SelectItem>
                      {salesReps.map((rep) => (
                        <SelectItem key={rep.id} id={rep.id}>
                          {rep.isActive ? rep.name : `${rep.name} (Inactive)`}
                        </SelectItem>
                      ))}
                    </Select>
                  </div>
                );
              },
            } satisfies ColumnDef<Lead>,
          ]
        : []),
      {
        id: "createdAt",
        accessorFn: (row) => getLeadDateEpochMs(row, "created"),
        header: "Added",
        cell: ({ row }) => {
          const lead = row.original;
          const formatted = formatLeadDateShort(lead.createdAt || lead.assignedAt);
          return (
            <div className="flex flex-col gap-0.5 whitespace-nowrap">
              <span className="text-caption-1-medium text-text-primary tabular-nums">
                {formatted}
              </span>
              <span className="text-caption-1-regular text-text-tertiary">
                {lead.assignedBy}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "nextFollowUp",
        header: "Site Visit / Follow-up",
        cell: ({ row }) => {
          const lead = row.original;
          if (lead.siteVisit.status === "Scheduled" || lead.siteVisit.status === "Rescheduled") {
            return (
              <div className="flex flex-col gap-0.5">
                <span className="inline-flex items-center gap-1 text-caption-1-medium text-text-primary">
                  <RiMapPinLine className="size-3.5 text-status-orange-text" aria-hidden />
                  {lead.siteVisit.date}
                </span>
                <span className="text-caption-1-regular text-text-tertiary">
                  {lead.siteVisit.time} ({lead.siteVisit.status})
                </span>
              </div>
            );
          }
          return (
            <div className="flex flex-col gap-0.5">
              <span
                className={cx(
                  "text-caption-1-medium",
                  lead.followUpUrgency === "Overdue"
                    ? "text-status-rose-text"
                    : lead.followUpUrgency === "Due Today"
                      ? "text-status-orange-text"
                      : "text-text-secondary",
                )}
              >
                {lead.nextFollowUp}
              </span>
              <span className="text-caption-1-regular text-text-tertiary">
                {lead.lastCallOutcome}
              </span>
            </div>
          );
        },
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => {
          const lead = row.original;
          return (
            <div className="flex items-center justify-end gap-1">
              <Button
                iconOnly
                size="small"
                variant="ghost"
                leadingIcon={RiPhoneLine}
                aria-label={`Log call for ${lead.name}`}
                title="Log call / Update status"
                className="bg-status-blue-background/20 text-status-blue-text hover:bg-status-blue-background/40"
                onClick={() => onLogCall(lead)}
              />
              <Dropdown>
                <DropdownTrigger
                  aria-label={`Actions for ${lead.name}`}
                  className="inline-flex size-8 items-center justify-center rounded-lg text-foreground-icon-secondary transition-colors hover:bg-background-primary-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                >
                  <RiMore2Fill className="size-4" aria-hidden />
                </DropdownTrigger>
                <DropdownPopover placement="bottom end" aria-label={`Actions for ${lead.name}`}>
                  <DropdownGroup>
                    <DropdownItem onSelect={() => onSelectLead(lead)}>
                      <RiCalendarCheckLine className="size-4 text-foreground-icon-secondary" aria-hidden />
                      <span>Edit lead</span>
                    </DropdownItem>
                    <DropdownItem
                      onSelect={() => {
                        navigator.clipboard
                          .writeText(lead.phone)
                          .then(() => toast.success("Phone copied", { description: lead.phone }))
                          .catch(() => toast.info("Phone number", { description: lead.phone }));
                      }}
                    >
                      <RiFileCopyLine className="size-4 text-foreground-icon-secondary" aria-hidden />
                      <span>Copy phone number</span>
                    </DropdownItem>
                    <DropdownItem
                      onSelect={() => {
                        const digits = lead.phone.replace(/\D/g, "");
                        const waTarget = digits.length === 10 ? `91${digits}` : digits;
                        window.open(`https://wa.me/${waTarget}`, "_blank", "noopener,noreferrer");
                      }}
                    >
                      <RiWhatsappLine className="size-4 text-status-lime-text" aria-hidden />
                      <span>Open WhatsApp chat</span>
                    </DropdownItem>
                    {lead.stage !== "Qualified" && (
                      <DropdownItem onSelect={() => onChangeStage(lead.id, "Qualified")}>
                        <span>Mark Qualified</span>
                      </DropdownItem>
                    )}
                    {lead.stage !== "Visit Scheduled" && (
                      <DropdownItem onSelect={() => onChangeStage(lead.id, "Visit Scheduled")}>
                        <span>Mark Visit Scheduled</span>
                      </DropdownItem>
                    )}
                    {lead.stage !== "Visit Done" && (
                      <DropdownItem onSelect={() => onChangeStage(lead.id, "Visit Done")}>
                        <span>Mark Visit Done</span>
                      </DropdownItem>
                    )}
                    {lead.stage !== "Not Interested" && (
                      <DropdownItem onSelect={() => onChangeStage(lead.id, "Not Interested")}>
                        <span className="text-status-rose-text">Mark Not Interested</span>
                      </DropdownItem>
                    )}
                  </DropdownGroup>
                </DropdownPopover>
              </Dropdown>
            </div>
          );
        },
      },
    ],
    [onSelectLead, onChangeStage, onLogCall, salesReps, onAssignRep],
  );

  const table = useReactTable({
    data: filteredLeads,
    columns,
    getRowId: (row) => row.id,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const pageCount = Math.max(1, table.getPageCount());

  const activeRepName =
    repFilter && repFilter !== "All" && repFilter !== "unassigned"
      ? salesReps?.find((r) => r.id === repFilter)?.name
      : null;

  const headingTitle = salesReps
    ? repFilter === "unassigned"
      ? "Unassigned Leads Queue"
      : activeRepName
        ? `${activeRepName} Leads`
        : "All CRM Leads"
    : "My Assigned Leads";

  return (
    <section
      className={cx(
        "flex flex-col gap-4 rounded-2xl border border-separator-border bg-background-secondary-default p-4 shadow-xs",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-headline-medium text-text-primary">{headingTitle}</h2>
          <p className="text-caption-1-regular text-text-tertiary">
            {filteredLeads.length} {filteredLeads.length === 1 ? "lead" : "leads"} matching current view; click any row to log calls or schedule visits
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SearchField
            aria-label="Search leads"
            placeholder="Search name, phone, project…"
            size="small"
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }}
            className="w-full sm:w-64"
          />
          {onRefresh && (
            <Button
              variant="secondary"
              size="small"
              leadingIcon={RiRefreshLine}
              disabled={refreshing}
              className="hover:border-status-blue-text/30 hover:bg-status-blue-background/20 hover:text-status-blue-text"
              onClick={async () => {
                setRefreshing(true);
                try {
                  await onRefresh();
                } finally {
                  setRefreshing(false);
                }
              }}
            >
              {refreshing ? "Refreshing…" : "Refresh"}
            </Button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <SegmentedControl
          aria-label="Filter leads by stage"
          selectedKeys={[stageFilter]}
          onSelectionChange={(keys) => {
            const first = Array.from(keys)[0];
            if (first) {
              onStageFilterChange(String(first) as "All" | LeadStage);
              setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }
          }}
        >
          {STAGE_FILTERS.map((stage) => (
            <SegmentedControlItem key={stage} id={stage}>
              {stage}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>

      <Table aria-label="Assigned leads table" size="sm">
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) =>
            headerGroup.headers.map((header) => {
              const canSort = header.column.getCanSort();
              const sorted = header.column.getIsSorted();
              return (
                <TableColumn key={header.id} isRowHeader={header.id === "name"}>
                  {canSort ? (
                    <button
                      type="button"
                      onClick={header.column.getToggleSortingHandler()}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      <ChevronSortDown
                        className={cx(
                          "size-3 transition-transform motion-reduce:transition-none",
                          sorted === "asc" && "rotate-180 text-text-primary",
                          sorted === "desc" && "text-text-primary",
                          !sorted && "opacity-40",
                        )}
                      />
                    </button>
                  ) : (
                    flexRender(header.column.columnDef.header, header.getContext())
                  )}
                </TableColumn>
              );
            }),
          )}
        </TableHeader>

        <TableBody>
          {table.getRowModel().rows.length === 0 ? (
            <TableRow key="empty-row" id="empty-row">
              <TableCell colSpan={columns.length} className="py-8 text-center text-body-regular text-text-tertiary">
                No leads match the selected filters.
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.original.id} id={row.original.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {filteredLeads.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-caption-1-regular text-text-tertiary">
              Page {pagination.pageIndex + 1} of {pageCount}
            </span>
            <Select
              aria-label="Rows per page"
              size="sm"
              selectedKey={String(pagination.pageSize)}
              onSelectionChange={(key) => {
                if (key) {
                  setPagination({
                    pageIndex: 0,
                    pageSize: Number(key),
                  });
                }
              }}
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <SelectItem key={String(size)} id={String(size)}>
                  {size} per page
                </SelectItem>
              ))}
            </Select>
          </div>

          {pageCount > 1 && (
            <Pagination
              page={pagination.pageIndex + 1}
              totalPages={pageCount}
              onChange={(nextPage) =>
                setPagination((prev) => ({ ...prev, pageIndex: nextPage - 1 }))
              }
            />
          )}
        </div>
      )}
    </section>
  );
}
