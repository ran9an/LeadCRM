"use client";

import { useEffect, useState } from "react";
import {
  RiCalendarLine,
  RiDeleteBinLine,
  RiHistoryLine,
  RiMailLine,
  RiMapPinLine,
  RiPhoneLine,
  RiUserReceived2Line,
  RiWhatsappLine,
} from "@remixicon/react";
import { Avatar } from "@/components/base/avatar/avatar";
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
import { Select, SelectItem } from "@/components/base/select/select";
import { Switch } from "@/components/base/switch/switch";
import { Textarea } from "@/components/base/textarea/textarea";
import {
  DEFAULT_PROJECT_NAMES,
  QUALIFICATION_CONFIG,
  SOURCE_CONFIG,
  STAGE_CONFIG,
  type CallDisposition,
  type FollowUpReminder,
  type Lead,
  type LeadActivity,
  type LeadStage,
  type PlotProject,
  type PlotSizePref,
  type QualificationStatus,
  type SalesRep,
  type SiteVisitStatus,
} from "@/data/crm-data";

const STAGES: LeadStage[] = [
  "New",
  "Contacted",
  "Qualified",
  "Visit Scheduled",
  "Visit Done",
  "Booked",
  "Not Interested",
];
const QUALIFICATIONS: QualificationStatus[] = ["Hot", "Warm", "Cold", "Pending"];
const DISPOSITIONS: CallDisposition[] = [
  "Not Called Yet",
  "Connected - Interested",
  "Site Visit Confirmed",
  "Callback Requested",
  "Ringing / No Answer",
  "Switched Off",
  "Not Interested",
];
const PLOT_SIZES: PlotSizePref[] = [
  "30×40 (1200 sq.ft)",
  "30×50 (1500 sq.ft)",
  "40×60 (2400 sq.ft)",
  "50×80 (4000 sq.ft)",
  "Corner Plot",
];
const VISIT_STATUSES: SiteVisitStatus[] = [
  "None",
  "Scheduled",
  "Completed",
  "Rescheduled",
  "No Show",
];

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)[0]
      ?.slice(0, 2)
      .toUpperCase() ?? "LD"
  );
}

export function LeadDetailDrawer({
  lead,
  isOpen,
  onOpenChange,
  onSave,
  onCreateReminder,
  onDelete,
  salesReps,
  projectNames = DEFAULT_PROJECT_NAMES,
  activities = [],
}: {
  lead: Lead | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (updated: Lead) => void;
  onCreateReminder?: (reminder: FollowUpReminder) => Promise<void> | void;
  onDelete?: (leadId: string) => Promise<void> | void;
  salesReps?: SalesRep[];
  projectNames?: PlotProject[];
  activities?: LeadActivity[];
}) {
  const [stage, setStage] = useState<LeadStage>("New");
  const [qualification, setQualification] = useState<QualificationStatus>("Pending");
  const [callOutcome, setCallOutcome] = useState<CallDisposition>("Not Called Yet");
  const [project, setProject] = useState<PlotProject>(DEFAULT_PROJECT_NAMES[0]);
  const [plotSize, setPlotSize] = useState<PlotSizePref>("30×40 (1200 sq.ft)");
  const [visitStatus, setVisitStatus] = useState<SiteVisitStatus>("None");
  const [visitDate, setVisitDate] = useState("");
  const [visitTime, setVisitTime] = useState("");
  const [pickupRequired, setPickupRequired] = useState(false);
  const [nextFollowUp, setNextFollowUp] = useState("");
  const [addReminder, setAddReminder] = useState(false);
  const [reminderType, setReminderType] = useState<FollowUpReminder["type"]>("call");
  const [reminderDue, setReminderDue] = useState<FollowUpReminder["dueLabel"]>("Today");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [assignedTo, setAssignedTo] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (lead) {
      setStage(lead.stage);
      setQualification(lead.qualification);
      setCallOutcome(lead.lastCallOutcome);
      setProject(lead.project);
      setPlotSize(lead.plotSize);
      setVisitStatus(lead.siteVisit.status);
      setVisitDate(lead.siteVisit.date ?? "");
      setVisitTime(lead.siteVisit.time ?? "");
      setPickupRequired(Boolean(lead.siteVisit.pickupRequired));
      setNextFollowUp(lead.nextFollowUp);
      setAddReminder(false);
      setReminderType("call");
      setReminderDue("Today");
      setConfirmDelete(false);
      setAssignedTo(lead.assignedTo);
      setNotes(lead.notes);
    }
  }, [lead]);

  if (!lead) return null;

  const availableProjects = projectNames.includes(project)
    ? projectNames
    : [project, ...projectNames];
  const stageMeta = STAGE_CONFIG[stage];
  const qualMeta = QUALIFICATION_CONFIG[qualification];

  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement="end"
      size="md"
      aria-label={`Lead details for ${lead.name}`}
    >
      {({ close }) => (
        <>
          <DrawerHeader
            title={lead.name}
            description={`${lead.id} (${lead.city}) — Assigned by ${lead.assignedBy}`}
          />
          <DrawerBody className="flex flex-col gap-4">
            {/* Lead summary + Contact Details */}
            <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-3.5">
              <div className="flex items-center gap-3">
                <Avatar
                  size="lg"
                  color={lead.avatarColor}
                  initials={getInitials(lead.name)}
                />
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Chip variant="bold" color={stageMeta.chipColor}>
                      {stageMeta.label}
                    </Chip>
                    <Chip variant="caption" color={qualMeta.chipColor}>
                      {qualMeta.label}
                    </Chip>
                    <Chip variant="subtle" color={SOURCE_CONFIG[lead.source]}>
                      {lead.source}
                    </Chip>
                  </div>
                  <p className="text-caption-1-regular text-text-tertiary">
                    Assigned: {lead.assignedAt}
                  </p>
                </div>
              </div>

              <Divider />

              <div className="flex flex-col gap-2 text-body-regular text-text-secondary">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <RiPhoneLine className="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden />
                    <span dir="ltr" className="text-body-medium text-text-primary">{lead.phone}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={`tel:${lead.phone.replace(/\s+/g, "")}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-border-button-default bg-background-secondary-default px-2 py-1 text-caption-1-medium text-text-primary hover:bg-background-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                    >
                      <RiPhoneLine className="size-3.5" aria-hidden />
                      <span>Call</span>
                    </a>
                    <a
                      href={`https://wa.me/${lead.phone.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-border-button-default bg-background-secondary-default px-2 py-1 text-caption-1-medium text-text-primary hover:bg-background-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                    >
                      <RiWhatsappLine className="size-3.5 text-status-lime-text" aria-hidden />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <RiMailLine className="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden />
                  <span dir="ltr">{lead.email}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <RiUserReceived2Line className="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden />
                  <span>Last contact: {lead.lastContact}</span>
                </div>
              </div>
            </div>

            <Divider />

            {/* Call & Qualification */}
            <div className="flex flex-col gap-3">
              <h3 className="text-caption-1-semibold text-text-secondary">
                Call &amp; Lead Qualification
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Select
                  label="Lead Stage"
                  selectedKey={stage}
                  onSelectionChange={(key) => {
                    if (key) setStage(String(key) as LeadStage);
                  }}
                >
                  {STAGES.map((s) => (
                    <SelectItem key={s} id={s}>
                      {s}
                    </SelectItem>
                  ))}
                </Select>

                {salesReps && (
                  <Select
                    label="Assigned Sales Rep"
                    selectedKey={assignedTo || "unassigned"}
                    onSelectionChange={(key) => {
                      if (key) setAssignedTo(String(key));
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
                )}

                <Select
                  label="Qualification"
                  selectedKey={qualification}
                  onSelectionChange={(key) => {
                    if (key) setQualification(String(key) as QualificationStatus);
                  }}
                >
                  {QUALIFICATIONS.map((q) => (
                    <SelectItem key={q} id={q}>
                      {q}
                    </SelectItem>
                  ))}
                </Select>
              </div>

              <Select
                label="Last Call Outcome"
                selectedKey={callOutcome}
                onSelectionChange={(key) => {
                  if (key) setCallOutcome(String(key) as CallDisposition);
                }}
              >
                {DISPOSITIONS.map((d) => (
                  <SelectItem key={d} id={d}>
                    {d}
                  </SelectItem>
                ))}
              </Select>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Select
                  label="Interested Project"
                  selectedKey={project}
                  onSelectionChange={(key) => {
                    if (key) setProject(String(key) as PlotProject);
                  }}
                >
                  {availableProjects.map((p) => (
                    <SelectItem key={p} id={p}>
                      {p}
                    </SelectItem>
                  ))}
                </Select>

                <Select
                  label="Plot Size Preference"
                  selectedKey={plotSize}
                  onSelectionChange={(key) => {
                    if (key) setPlotSize(String(key) as PlotSizePref);
                  }}
                >
                  {PLOT_SIZES.map((sz) => (
                    <SelectItem key={sz} id={sz}>
                      {sz}
                    </SelectItem>
                  ))}
                </Select>
              </div>
            </div>

            <Divider />

            {/* Site Visit Scheduling */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <RiMapPinLine className="size-4 text-status-orange-text" aria-hidden />
                <h3 className="text-caption-1-semibold text-text-secondary">
                  Site Visit Tracking
                </h3>
              </div>

              <Select
                label="Site Visit Status"
                selectedKey={visitStatus}
                onSelectionChange={(key) => {
                  if (key) {
                    const next = String(key) as SiteVisitStatus;
                    setVisitStatus(next);
                    if (next === "Scheduled" && (stage === "New" || stage === "Contacted" || stage === "Qualified")) {
                      setStage("Visit Scheduled");
                    } else if (next === "Completed" && stage !== "Booked") {
                      setStage("Visit Done");
                    }
                  }
                }}
              >
                {VISIT_STATUSES.map((vs) => (
                  <SelectItem key={vs} id={vs}>
                    {vs}
                  </SelectItem>
                ))}
              </Select>

              {visitStatus !== "None" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Visit Date"
                    placeholder="e.g. Dec 8, 2026"
                    value={visitDate}
                    onChange={setVisitDate}
                  />
                  <Input
                    label="Visit Time"
                    placeholder="e.g. 10:30 AM"
                    value={visitTime}
                    onChange={setVisitTime}
                  />
                </div>
              )}

              {visitStatus === "Scheduled" && (
                <Switch
                  isSelected={pickupRequired}
                  onChange={setPickupRequired}
                >
                  Cab / Site pickup required
                </Switch>
              )}
            </div>

            <Divider />

            {/* Follow-up & Notes */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <RiCalendarLine className="size-4 text-foreground-icon-secondary" aria-hidden />
                <h3 className="text-caption-1-semibold text-text-secondary">
                  Follow-up &amp; Remarks
                </h3>
              </div>
              <Input
                label="Next Follow-up Reminder"
                placeholder="e.g. Tomorrow, 11:00 AM"
                value={nextFollowUp}
                onChange={setNextFollowUp}
              />

              {onCreateReminder && (
                <div className="flex flex-col gap-2 rounded-xl border border-separator-border bg-background-primary-default p-3">
                  <Switch isSelected={addReminder} onChange={setAddReminder}>
                    Add to Follow-ups checklist
                  </Switch>
                  {addReminder && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Select
                        label="Reminder Type"
                        size="sm"
                        selectedKey={reminderType}
                        onSelectionChange={(k) => {
                          if (k) setReminderType(String(k) as FollowUpReminder["type"]);
                        }}
                      >
                        <SelectItem key="call" id="call">Call</SelectItem>
                        <SelectItem key="callback" id="callback">Callback</SelectItem>
                        <SelectItem key="site-visit" id="site-visit">Site Visit</SelectItem>
                        <SelectItem key="whatsapp" id="whatsapp">WhatsApp</SelectItem>
                      </Select>
                      <Select
                        label="Due"
                        size="sm"
                        selectedKey={reminderDue}
                        onSelectionChange={(k) => {
                          if (k) setReminderDue(String(k) as FollowUpReminder["dueLabel"]);
                        }}
                      >
                        <SelectItem key="Today" id="Today">Today</SelectItem>
                        <SelectItem key="Tomorrow" id="Tomorrow">Tomorrow</SelectItem>
                        <SelectItem key="Upcoming" id="Upcoming">Upcoming</SelectItem>
                      </Select>
                    </div>
                  )}
                </div>
              )}

              <Textarea
                label="Call / Site Visit Notes (Visible to Admin)"
                placeholder="Record plot preference, facing, family feedback, or callback reason..."
                value={notes}
                onChange={setNotes}
                rows={3}
              />
            </div>

            {activities.length > 0 && (
              <>
                <Divider />
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center gap-2">
                    <RiHistoryLine className="size-4 text-foreground-icon-secondary" aria-hidden />
                    <h3 className="text-caption-1-semibold text-text-secondary">
                      Real-Time Activity Log
                    </h3>
                  </div>
                  <div className="flex flex-col gap-2">
                    {activities.slice(0, 8).map((act) => (
                      <div
                        key={act.id}
                        className="rounded-xl border border-separator-border bg-background-primary-default px-3 py-2 text-caption-1-regular"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-text-primary">
                            {act.actorName || "System"}
                          </span>
                          <span className="text-text-tertiary">
                            {new Date(act.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-0.5 text-text-secondary">{act.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </DrawerBody>
          <DrawerFooter className="flex w-full items-center justify-between gap-2">
            <div>
              {onDelete && (
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={RiDeleteBinLine}
                  onClick={async () => {
                    if (!confirmDelete) {
                      setConfirmDelete(true);
                      return;
                    }
                    await onDelete(lead.id);
                    close();
                  }}
                >
                  {confirmDelete ? "Confirm Delete" : "Delete Lead"}
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={async () => {
                  const targetRep = salesReps ? assignedTo || "unassigned" : lead.assignedTo;
                  onSave({
                    ...lead,
                    stage,
                    qualification,
                    lastCallOutcome: callOutcome,
                    project,
                    plotSize,
                    assignedTo: targetRep,
                    nextFollowUp: nextFollowUp.trim() || "Updated",
                    followUpUrgency:
                      stage === "Booked" || stage === "Not Interested"
                        ? "None"
                        : reminderDue === "Today" && addReminder
                          ? "Due Today"
                          : lead.followUpUrgency === "None"
                            ? "Upcoming"
                            : lead.followUpUrgency,
                    lastContact: "Just now",
                    siteVisit: {
                      status: visitStatus,
                      date: visitDate || undefined,
                      time: visitTime || undefined,
                      project,
                      pickupRequired,
                    },
                    notes,
                  });
                  if (addReminder && onCreateReminder) {
                    await onCreateReminder({
                      id: `REM-${Date.now()}`,
                      assignedTo: targetRep,
                      leadId: lead.id,
                      leadName: lead.name,
                      phone: lead.phone,
                      project,
                      source: lead.source,
                      type: reminderType,
                      title: `${nextFollowUp.trim() || `${reminderType} follow-up`} — ${lead.name}`,
                      dueLabel: reminderDue,
                      time: nextFollowUp.trim() || reminderDue,
                      urgent: reminderDue === "Today",
                      completed: false,
                    });
                  }
                  close();
                }}
              >
                Save &amp; Update Admin
              </Button>
            </div>
          </DrawerFooter>
        </>
      )}
    </Drawer>
  );
}
