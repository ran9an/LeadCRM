"use client";

import { useEffect, useState } from "react";
import {
  RiCalendarLine,
  RiCheckLine,
  RiDeleteBinLine,
  RiEditLine,
  RiHistoryLine,
  RiHome4Line,
  RiMailLine,
  RiMapPinLine,
  RiPhoneLine,
  RiUserReceived2Line,
  RiWhatsappLine,
} from "@remixicon/react";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Button, ButtonLink } from "@/components/base/buttons/button";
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
  GENERAL_ENQUIRY_PROJECT,
  NOT_INTERESTED_REASONS,
  QUALIFICATION_CONFIG,
  SOURCE_CONFIG,
  STAGE_CONFIG,
  normalizePhoneDigits,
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
  "30×45 (1350 sq.ft)",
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
  existingLeads = [],
  projectNames = DEFAULT_PROJECT_NAMES,
  activities = [],
}: {
  lead: Lead | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (updated: Lead) => Promise<boolean | void> | boolean | void;
  onCreateReminder?: (reminder: FollowUpReminder) => Promise<void> | void;
  onDelete?: (leadId: string) => Promise<void> | void;
  salesReps?: SalesRep[];
  existingLeads?: Lead[];
  projectNames?: PlotProject[];
  activities?: LeadActivity[];
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [editingContact, setEditingContact] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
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
  const [notInterestedReasonOption, setNotInterestedReasonOption] = useState("");
  const [notInterestedCustomReason, setNotInterestedCustomReason] = useState("");

  useEffect(() => {
    if (lead) {
      setName(lead.name);
      setPhone(lead.phone);
      setEmail(lead.email);
      setCity(lead.city);
      setAddress(lead.address ?? "");
      setEditingContact(false);
      setContactError(null);
      setSaving(false);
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

      const savedReason = (lead.notInterestedReason ?? "").trim();
      const builtInMatch = NOT_INTERESTED_REASONS.find(
        (reason) => reason !== "Other" && reason === savedReason,
      );
      if (builtInMatch) {
        setNotInterestedReasonOption(builtInMatch);
        setNotInterestedCustomReason("");
      } else if (savedReason) {
        setNotInterestedReasonOption("Other");
        setNotInterestedCustomReason(savedReason);
      } else {
        setNotInterestedReasonOption("");
        setNotInterestedCustomReason("");
      }
    }
  }, [lead]);

  if (!lead) return null;

  const availableProjects = Array.from(
    new Set([project, ...projectNames, GENERAL_ENQUIRY_PROJECT].filter(Boolean)),
  );
  const stageMeta = STAGE_CONFIG[stage];
  const qualMeta = QUALIFICATION_CONFIG[qualification];

  const normalizedEditedPhone = normalizePhoneDigits(phone);
  const duplicatePhoneLead =
    normalizedEditedPhone.length === 10
      ? existingLeads.find(
          (other) =>
            other.id !== lead.id &&
            normalizePhoneDigits(other.phone) === normalizedEditedPhone,
        )
      : undefined;

  const contactDirty =
    name.trim() !== lead.name.trim() ||
    phone.trim() !== lead.phone.trim() ||
    email.trim() !== lead.email.trim() ||
    city.trim() !== lead.city.trim() ||
    address.trim() !== (lead.address ?? "").trim();

  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement="end"
      size="md"
      aria-label={`Lead details for ${name.trim() || lead.name}`}
    >
      {({ close }) => (
        <>
          <DrawerHeader
            title={name.trim() || lead.name}
            description={`${lead.id}${city.trim() ? ` (${city.trim()})` : ""} — Assigned by ${lead.assignedBy}`}
          />
          <DrawerBody className="flex flex-col gap-4">
            {/* Lead summary + Contact Details */}
            <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <Avatar
                    size="lg"
                    color={lead.avatarColor}
                    initials={getInitials(name.trim() || lead.name)}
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
                      {contactDirty && !editingContact && (
                        <Chip variant="subtle" color="orange">
                          Edited
                        </Chip>
                      )}
                    </div>
                    <p className="text-caption-1-regular text-text-tertiary">
                      Assigned: {lead.assignedAt}
                    </p>
                  </div>
                </div>

                <Button
                  variant="secondary"
                  size="xs"
                  leadingIcon={editingContact ? RiCheckLine : RiEditLine}
                  onClick={() => {
                    setContactError(null);
                    setEditingContact((prev) => !prev);
                  }}
                >
                  {editingContact ? "Done" : "Edit"}
                </Button>
              </div>

              <Divider />

              {editingContact ? (
                <div className="flex flex-col gap-3">
                  <Input
                    label="Full Name"
                    isRequired
                    placeholder="Lead full name"
                    value={name}
                    onChange={(v) => {
                      setName(v);
                      if (contactError) setContactError(null);
                    }}
                  />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input
                      label="Phone Number"
                      isRequired
                      placeholder="+91 98450 00000"
                      value={phone}
                      onChange={(v) => {
                        setPhone(v);
                        if (contactError) setContactError(null);
                      }}
                    />
                    <Input
                      label="Email"
                      type="email"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(v) => {
                        setEmail(v);
                        if (contactError) setContactError(null);
                      }}
                    />
                  </div>
                  {duplicatePhoneLead && (
                    <p className="text-caption-1-medium text-status-orange-text">
                      Note: {duplicatePhoneLead.name} ({duplicatePhoneLead.id}) also uses this phone number.
                    </p>
                  )}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input
                      label="City"
                      placeholder="e.g. Bengaluru"
                      value={city}
                      onChange={setCity}
                    />
                    <Input
                      label="Address"
                      placeholder="Street, area, or landmark"
                      value={address}
                      onChange={setAddress}
                    />
                  </div>
                  {contactError && (
                    <p role="alert" className="text-caption-1-medium text-text-error-primary">
                      {contactError}
                    </p>
                  )}
                  {contactDirty && (
                    <div className="flex justify-end">
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => {
                          setName(lead.name);
                          setPhone(lead.phone);
                          setEmail(lead.email);
                          setCity(lead.city);
                          setAddress(lead.address ?? "");
                          setContactError(null);
                        }}
                      >
                        Reset
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-2 text-body-regular text-text-secondary">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <RiPhoneLine className="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden />
                      <span dir="ltr" className="text-body-medium text-text-primary">
                        {phone.trim() || "—"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <ButtonLink
                        variant="secondary"
                        size="xs"
                        leadingIcon={RiPhoneLine}
                        href={`tel:${phone.replace(/\s+/g, "")}`}
                      >
                        Call
                      </ButtonLink>
                      <ButtonLink
                        variant="secondary"
                        size="xs"
                        leadingIcon={RiWhatsappLine}
                        href={`https://wa.me/${phone.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        WhatsApp
                      </ButtonLink>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <RiMailLine className="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden />
                    <span dir="ltr">{email.trim() || "—"}</span>
                  </div>
                  {(address.trim() || city.trim()) && (
                    <div className="flex items-start gap-2.5">
                      <RiHome4Line className="mt-0.5 size-4 shrink-0 text-foreground-icon-secondary" aria-hidden />
                      <span>
                        {[address.trim(), city.trim()].filter(Boolean).join(", ")}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2.5">
                    <RiUserReceived2Line className="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden />
                    <span>Last contact: {lead.lastContact}</span>
                  </div>
                </div>
              )}
            </div>

            {(lead.campaignId ||
              lead.campaignName ||
              lead.adId ||
              lead.adName ||
              lead.placement ||
              lead.formName) && (
              <div className="flex flex-col gap-2 rounded-2xl border border-separator-border bg-background-primary-default p-3.5 text-caption-1-regular">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-caption-1-semibold text-text-secondary">
                    Ad &amp; Campaign Attribution
                  </span>
                  {lead.placement && (
                    <Chip variant="subtle" color="blue">
                      {lead.placement}
                    </Chip>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {lead.campaignName && (
                    <div>
                      <span className="text-text-tertiary">Campaign: </span>
                      <span className="text-text-primary">{lead.campaignName}</span>
                    </div>
                  )}
                  {lead.campaignId && (
                    <div>
                      <span className="text-text-tertiary">Campaign ID: </span>
                      <code dir="ltr" className="tabular-nums text-text-primary">
                        {lead.campaignId}
                      </code>
                    </div>
                  )}
                  {lead.adsetName && (
                    <div>
                      <span className="text-text-tertiary">Ad Set: </span>
                      <span className="text-text-primary">{lead.adsetName}</span>
                    </div>
                  )}
                  {lead.adsetId && (
                    <div>
                      <span className="text-text-tertiary">Ad Set ID: </span>
                      <code dir="ltr" className="tabular-nums text-text-primary">
                        {lead.adsetId}
                      </code>
                    </div>
                  )}
                  {lead.adName && (
                    <div>
                      <span className="text-text-tertiary">Ad: </span>
                      <span className="text-text-primary">{lead.adName}</span>
                    </div>
                  )}
                  {lead.adId && (
                    <div>
                      <span className="text-text-tertiary">Ad ID: </span>
                      <code dir="ltr" className="tabular-nums text-text-primary">
                        {lead.adId}
                      </code>
                    </div>
                  )}
                  {lead.formName && (
                    <div>
                      <span className="text-text-tertiary">Form: </span>
                      <span className="text-text-primary">{lead.formName}</span>
                    </div>
                  )}
                  {lead.formId && (
                    <div>
                      <span className="text-text-tertiary">Form ID: </span>
                      <code dir="ltr" className="tabular-nums text-text-primary">
                        {lead.formId}
                      </code>
                    </div>
                  )}
                </div>
              </div>
            )}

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

              {(stage === "Not Interested" || callOutcome === "Not Interested") && (
                <div className="flex flex-col gap-2.5 rounded-xl border border-separator-border bg-background-primary-default p-3">
                  <Select
                    label="Not Interested Reason"
                    placeholder="Select exact reason..."
                    selectedKey={notInterestedReasonOption || null}
                    onSelectionChange={(key) => {
                      if (key) setNotInterestedReasonOption(String(key));
                    }}
                  >
                    {NOT_INTERESTED_REASONS.map((reason) => (
                      <SelectItem key={reason} id={reason}>
                        {reason}
                      </SelectItem>
                    ))}
                  </Select>
                  {notInterestedReasonOption === "Other" && (
                    <Input
                      label="Exact Pain Point"
                      placeholder="e.g. Budget max 25L, wants east-facing corner plot near metro…"
                      value={notInterestedCustomReason}
                      onChange={setNotInterestedCustomReason}
                    />
                  )}
                  <p className="text-caption-1-regular text-text-tertiary">
                    Logged in CRM notes and synced as a Meta CAPI DisqualifiedLead signal (when enabled).
                  </p>
                </div>
              )}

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
                label="Notes"
                placeholder="Record plot preference, facing, family feedback, or callback reason…"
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
                          <span className="text-caption-1-semibold text-text-primary">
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
                  variant={confirmDelete ? "danger" : "secondary"}
                  size="small"
                  leadingIcon={RiDeleteBinLine}
                  aria-label={confirmDelete ? `Confirm delete ${lead.name}` : `Delete ${lead.name}`}
                  onClick={async () => {
                    if (!confirmDelete) {
                      setConfirmDelete(true);
                      return;
                    }
                    await onDelete(lead.id);
                    close();
                  }}
                >
                  {confirmDelete ? "Confirm" : "Delete"}
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
              <Button
                variant="primary"
                disabled={saving}
                onClick={async () => {
                  const trimmedName = name.trim();
                  const trimmedPhone = phone.trim();
                  const trimmedEmail = email.trim();
                  const trimmedCity = city.trim();
                  const trimmedAddress = address.trim();

                  if (!trimmedName) {
                    setEditingContact(true);
                    setContactError("Lead name is required.");
                    return;
                  }
                  if (trimmedPhone.replace(/\D/g, "").length < 7) {
                    setEditingContact(true);
                    setContactError("Enter a valid phone number (at least 7 digits).");
                    return;
                  }
                  if (
                    trimmedEmail &&
                    trimmedEmail !== "not-provided@prospect.in" &&
                    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
                  ) {
                    setEditingContact(true);
                    setContactError("Enter a valid email address.");
                    return;
                  }

                  setContactError(null);
                  setSaving(true);
                  try {
                    const targetRep = salesReps ? assignedTo || "unassigned" : lead.assignedTo;
                    const showDisqualifiedReason =
                      stage === "Not Interested" || callOutcome === "Not Interested";
                    const resolvedNotInterestedReason = showDisqualifiedReason
                      ? (notInterestedReasonOption === "Other"
                          ? notInterestedCustomReason.trim() || "Other"
                          : notInterestedReasonOption.trim()) || undefined
                      : undefined;
                    const saved = await onSave({
                      ...lead,
                      name: trimmedName,
                      phone: trimmedPhone,
                      email: trimmedEmail || "not-provided@prospect.in",
                      city: trimmedCity || "Bengaluru",
                      address: trimmedAddress,
                      stage,
                      qualification,
                      lastCallOutcome: callOutcome,
                      notInterestedReason: resolvedNotInterestedReason,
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
                    if (saved === false) return;
                    if (addReminder && onCreateReminder) {
                      await onCreateReminder({
                        id: `REM-${Date.now()}`,
                        assignedTo: targetRep,
                        leadId: lead.id,
                        leadName: trimmedName,
                        phone: trimmedPhone,
                        project,
                        source: lead.source,
                        type: reminderType,
                        title: `${nextFollowUp.trim() || `${reminderType} follow-up`} — ${trimmedName}`,
                        dueLabel: reminderDue,
                        time: nextFollowUp.trim() || reminderDue,
                        urgent: reminderDue === "Today",
                        completed: false,
                      });
                    }
                    close();
                  } finally {
                    setSaving(false);
                  }
                }}
              >
                {saving ? "Updating…" : "Update"}
              </Button>
            </div>
          </DrawerFooter>
        </>
      )}
    </Drawer>
  );
}
