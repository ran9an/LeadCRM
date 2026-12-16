"use client";

import { useEffect, useMemo, useState } from "react";
import { Heading as AriaHeading } from "react-aria-components";
import {
  RiCalendarLine,
  RiCheckLine,
  RiDeleteBinLine,
  RiEditLine,
  RiFileCopyLine,
  RiHistoryLine,
  RiMailLine,
  RiMapPinLine,
  RiPhoneLine,
  RiSmartphoneLine,
  RiWhatsappLine,
} from "@remixicon/react";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Button, ButtonLink } from "@/components/base/buttons/button";
import { CloseButton } from "@/components/base/buttons/close-button";
import { Divider } from "@/components/base/divider/divider";
import {
  Drawer,
  DrawerBody,
  DrawerFooter,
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
import { cx } from "@/utils/cx";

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
const QUICK_FOLLOW_UPS = ["Today, 6:00 PM", "Tomorrow, 11:00 AM", "In 3 days"];

const NO_EMAIL_SENTINEL = "not-provided@prospect.in";

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "LD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function waDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
}

function formatDisplayPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  const last10 = digits.slice(-10);
  if (last10.length === 10) {
    return `+91 ${last10.slice(0, 5)} ${last10.slice(5)}`;
  }
  return raw.trim() || "—";
}

function displayEmailValue(raw: string): string {
  const trimmed = raw.trim();
  return trimmed.toLowerCase() === NO_EMAIL_SENTINEL ? "" : trimmed;
}

function Eyebrow({
  icon: Icon,
  children,
}: {
  icon?: typeof RiMapPinLine;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {Icon && (
        <Icon className="size-3.5 shrink-0 text-foreground-icon-secondary" aria-hidden />
      )}
      <h3 className="text-caption-2-semibold uppercase tracking-wider text-text-tertiary">
        {children}
      </h3>
    </div>
  );
}

function CopyIdButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          // Clipboard permission unavailable
        }
      }}
      aria-label={copied ? "Copied ID" : `Copy ID ${value}`}
      className="mt-1 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-caption-1-regular text-text-secondary transition-colors hover:bg-background-secondary-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
    >
      <code dir="ltr" className="font-mono tabular-nums">
        {value}
      </code>
      {copied ? (
        <RiCheckLine className="size-3 text-status-lime-text" aria-hidden />
      ) : (
        <RiFileCopyLine className="size-3 text-foreground-icon-tertiary" aria-hidden />
      )}
    </button>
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
  const [saveError, setSaveError] = useState<string | null>(null);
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
    if (lead && isOpen) {
      setName(lead.name);
      setPhone(lead.phone);
      setEmail(displayEmailValue(lead.email));
      setCity(lead.city);
      setAddress(lead.address ?? "");
      setEditingContact(false);
      setContactError(null);
      setSaveError(null);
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
    // Reset only when switching leads or opening the drawer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lead?.id, isOpen]);

  const dirty = useMemo(() => {
    if (!lead) return false;
    const savedReason = (lead.notInterestedReason ?? "").trim();
    const showReason = stage === "Not Interested" || callOutcome === "Not Interested";
    const currentReason = showReason
      ? notInterestedReasonOption === "Other"
        ? notInterestedCustomReason.trim() || "Other"
        : notInterestedReasonOption.trim()
      : "";

    return (
      name.trim() !== lead.name.trim() ||
      phone.trim() !== lead.phone.trim() ||
      email.trim() !== displayEmailValue(lead.email) ||
      city.trim() !== lead.city.trim() ||
      address.trim() !== (lead.address ?? "").trim() ||
      stage !== lead.stage ||
      qualification !== lead.qualification ||
      callOutcome !== lead.lastCallOutcome ||
      project !== lead.project ||
      plotSize !== lead.plotSize ||
      assignedTo !== lead.assignedTo ||
      visitStatus !== lead.siteVisit.status ||
      visitDate !== (lead.siteVisit.date ?? "") ||
      visitTime !== (lead.siteVisit.time ?? "") ||
      pickupRequired !== Boolean(lead.siteVisit.pickupRequired) ||
      nextFollowUp !== lead.nextFollowUp ||
      notes !== lead.notes ||
      addReminder ||
      (showReason && currentReason !== savedReason)
    );
  }, [
    lead,
    name,
    phone,
    email,
    city,
    address,
    stage,
    qualification,
    callOutcome,
    project,
    plotSize,
    assignedTo,
    visitStatus,
    visitDate,
    visitTime,
    pickupRequired,
    nextFollowUp,
    notes,
    addReminder,
    notInterestedReasonOption,
    notInterestedCustomReason,
  ]);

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
    email.trim() !== displayEmailValue(lead.email) ||
    city.trim() !== lead.city.trim() ||
    address.trim() !== (lead.address ?? "").trim();

  const attributionCols = [
    { label: "Campaign", name: lead.campaignName, id: lead.campaignId },
    { label: "Ad set", name: lead.adsetName, id: lead.adsetId },
    { label: "Ad", name: lead.adName, id: lead.adId },
  ].filter((c) => c.name || c.id);

  const hasAttribution =
    attributionCols.length > 0 ||
    Boolean(lead.formName || lead.formId || lead.placement);

  const locationDisplay = [address.trim(), city.trim()].filter(Boolean).join(", ");
  const waTarget = waDigits(phone);

  const handleSubmit = async (close: () => void) => {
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
      trimmedEmail !== NO_EMAIL_SENTINEL &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
    ) {
      setEditingContact(true);
      setContactError("Enter a valid email address.");
      return;
    }

    setContactError(null);
    setSaveError(null);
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
      const callLogged =
        callOutcome !== lead.lastCallOutcome && callOutcome !== "Not Called Yet";

      const saved = await onSave({
        ...lead,
        name: trimmedName,
        phone: trimmedPhone,
        email: trimmedEmail || NO_EMAIL_SENTINEL,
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
        lastContact: callLogged ? "Just now" : lead.lastContact,
        siteVisit: {
          status: visitStatus,
          date: visitDate || undefined,
          time: visitTime || undefined,
          project,
          pickupRequired,
        },
        notes,
      });
      if (saved === false) {
        setSaveError("Could not save changes. Check your connection and try again.");
        return;
      }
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
    } catch {
      setSaveError("Something went wrong while saving. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement="end"
      size="lg"
      aria-label={`Lead details for ${name.trim() || lead.name}`}
    >
      {({ close }) => (
        <>
          {/* Docked Identity Header + Primary CTA Bar (kept outside scroll container for ScrollFade) */}
          <div className="flex shrink-0 flex-col gap-3.5 border-b border-separator-border px-4 pb-3.5">
            <div className="flex items-start gap-3">
              <Avatar
                size="lg"
                color={lead.avatarColor}
                initials={getInitials(name.trim() || lead.name)}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <AriaHeading
                      slot="title"
                      className="truncate text-title-2-bold text-text-primary"
                    >
                      {name.trim() || lead.name}
                    </AriaHeading>
                    <p className="mt-0.5 truncate text-caption-1-regular text-text-secondary">
                      <code dir="ltr" className="tabular-nums">
                        {lead.id}
                      </code>
                      {city.trim() ? ` · ${city.trim()}` : ""} · Assigned{" "}
                      {lead.assignedAt} via {lead.assignedBy}
                    </p>
                  </div>
                  <CloseButton
                    size="sm"
                    aria-label="Close lead details"
                    onClick={close}
                    className="-me-1 shrink-0"
                  />
                </div>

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
                      Contact Edited
                    </Chip>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ButtonLink
                variant="primary"
                size="medium"
                leadingIcon={RiPhoneLine}
                href={`tel:${waTarget ? `+${waTarget}` : phone.replace(/\s+/g, "")}`}
                className="flex-1"
              >
                Call now
              </ButtonLink>
              <ButtonLink
                variant="secondary"
                size="medium"
                leadingIcon={RiWhatsappLine}
                href={`https://wa.me/${waTarget}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 text-status-lime-text"
              >
                WhatsApp
              </ButtonLink>
              <Button
                variant="secondary"
                size="medium"
                leadingIcon={editingContact ? RiCheckLine : RiEditLine}
                onClick={() => {
                  setContactError(null);
                  setEditingContact((prev) => !prev);
                }}
              >
                {editingContact ? "Done" : "Edit"}
              </Button>
            </div>
          </div>

          <DrawerBody className="flex flex-col gap-3.5 pt-2">
            {/* 2-Column Split: Contact (left) + Activity Summary (right) */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <section className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-4">
                <Eyebrow>Contact</Eyebrow>
                {editingContact ? (
                  <div className="flex flex-col gap-2.5">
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
                    {duplicatePhoneLead && (
                      <p className="text-caption-1-medium text-status-orange-text">
                        Note: {duplicatePhoneLead.name} ({duplicatePhoneLead.id}) also uses this number.
                      </p>
                    )}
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
                            setEmail(displayEmailValue(lead.email));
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
                  <div className="flex flex-col gap-2.5 text-body-regular">
                    <div className="flex items-center gap-2.5 text-text-primary">
                      <RiSmartphoneLine
                        className="size-4 shrink-0 text-foreground-icon-secondary"
                        aria-hidden
                      />
                      <span dir="ltr" className="text-body-medium">
                        {formatDisplayPhone(phone)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 text-text-secondary">
                      <RiMailLine
                        className="size-4 shrink-0 text-foreground-icon-secondary"
                        aria-hidden
                      />
                      {email.trim() ? (
                        <span dir="ltr" className="truncate">
                          {email.trim()}
                        </span>
                      ) : (
                        <span className="text-text-tertiary">No email provided</span>
                      )}
                    </div>
                    <div className="flex items-start gap-2.5 text-text-secondary">
                      <RiMapPinLine
                        className="mt-0.5 size-4 shrink-0 text-foreground-icon-secondary"
                        aria-hidden
                      />
                      <span>{locationDisplay || "Bengaluru"}</span>
                    </div>
                  </div>
                )}
              </section>

              <section className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-4">
                <Eyebrow>Activity</Eyebrow>
                <div className="flex flex-col gap-2.5">
                  <div>
                    <p className="text-caption-1-regular text-text-tertiary">
                      Last contact
                    </p>
                    <p className="text-body-medium text-text-primary">
                      {lead.lastContact || "Not contacted"}
                    </p>
                  </div>
                  <div>
                    <p className="text-caption-1-regular text-text-tertiary">
                      Assigned
                    </p>
                    <p className="text-body-medium text-text-primary">
                      {lead.assignedAt} · {lead.assignedBy}
                    </p>
                  </div>
                  <div>
                    <p className="text-caption-1-regular text-text-tertiary">
                      Source
                    </p>
                    <p className="text-body-medium text-text-primary">
                      {lead.placement || lead.source}
                    </p>
                  </div>
                </div>
              </section>
            </div>

            {/* 3-Column Scannable Ad & Campaign Attribution Card */}
            {hasAttribution && (
              <section className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Eyebrow>Ad &amp; campaign attribution</Eyebrow>
                  {lead.placement && (
                    <Chip variant="subtle" color="blue">
                      {lead.placement}
                    </Chip>
                  )}
                </div>

                {attributionCols.length > 0 && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {attributionCols.map((col) => (
                      <div key={col.label} className="min-w-0">
                        <p className="text-caption-1-regular text-text-tertiary">
                          {col.label}
                        </p>
                        {col.name && (
                          <p className="truncate text-body-medium text-text-primary" title={col.name}>
                            {col.name}
                          </p>
                        )}
                        {col.id && <CopyIdButton value={col.id} />}
                      </div>
                    ))}
                  </div>
                )}

                {(lead.formName || lead.formId) && (
                  <div className="border-t border-separator-border pt-2.5">
                    <p className="text-caption-1-regular text-text-tertiary">
                      Lead Form
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {lead.formName && (
                        <span className="text-body-medium text-text-primary">
                          {lead.formName}
                        </span>
                      )}
                      {lead.formId && <CopyIdButton value={lead.formId} />}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Call & Lead Qualification Card */}
            <section className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-4">
              <Eyebrow>Call &amp; lead qualification</Eyebrow>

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
              </div>

              {(stage === "Not Interested" || callOutcome === "Not Interested") && (
                <div className="flex flex-col gap-2.5 rounded-xl border border-separator-border bg-background-secondary-default p-3">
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
            </section>

            {/* Site Visit & Follow-up Card */}
            <section className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-4">
              <Eyebrow icon={RiMapPinLine}>Site visit &amp; follow-up</Eyebrow>

              <Select
                label="Site Visit Status"
                selectedKey={visitStatus}
                onSelectionChange={(key) => {
                  if (key) {
                    const next = String(key) as SiteVisitStatus;
                    setVisitStatus(next);
                    if (
                      next === "Scheduled" &&
                      (stage === "New" ||
                        stage === "Contacted" ||
                        stage === "Qualified")
                    ) {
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
                    placeholder="e.g. Dec 20, 2026"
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

              <Divider />

              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-1.5">
                  <RiCalendarLine
                    className="size-3.5 text-foreground-icon-secondary"
                    aria-hidden
                  />
                  <span className="text-caption-1-semibold text-text-secondary">
                    Next Follow-up
                  </span>
                </div>
                <Input
                  label="Follow-up Reminder"
                  placeholder="e.g. Tomorrow, 11:00 AM"
                  value={nextFollowUp}
                  onChange={setNextFollowUp}
                />
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_FOLLOW_UPS.map((preset) => (
                    <Button
                      key={preset}
                      variant="secondary"
                      size="xs"
                      onClick={() => setNextFollowUp(preset)}
                    >
                      {preset}
                    </Button>
                  ))}
                </div>
              </div>

              {onCreateReminder && (
                <div className="flex flex-col gap-2 rounded-xl border border-separator-border bg-background-secondary-default p-3">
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
                          if (k)
                            setReminderType(
                              String(k) as FollowUpReminder["type"],
                            );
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
                          if (k)
                            setReminderDue(
                              String(k) as FollowUpReminder["dueLabel"],
                            );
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
            </section>

            {/* Real-Time Activity Log */}
            {activities.length > 0 && (
              <section className="flex flex-col gap-2.5 rounded-2xl border border-separator-border bg-background-primary-default p-4">
                <Eyebrow icon={RiHistoryLine}>
                  Real-time activity log ({activities.length})
                </Eyebrow>
                <div className="flex flex-col gap-2">
                  {activities.slice(0, 10).map((act) => (
                    <div
                      key={act.id}
                      className="rounded-xl border border-separator-border bg-background-secondary-default px-3 py-2 text-caption-1-regular"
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
              </section>
            )}
          </DrawerBody>

          <DrawerFooter
            className={cx(
              "flex w-full flex-col gap-2 border-t border-separator-border pt-3",
            )}
          >
            {saveError && (
              <p
                role="alert"
                className="text-caption-1-medium text-text-error-primary"
              >
                {saveError}
              </p>
            )}
            <div className="flex w-full items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {onDelete && (
                  <Button
                    variant={confirmDelete ? "danger" : "ghost"}
                    size="small"
                    leadingIcon={RiDeleteBinLine}
                    aria-label={
                      confirmDelete
                        ? `Confirm delete ${lead.name}`
                        : `Delete ${lead.name}`
                    }
                    onClick={async () => {
                      if (!confirmDelete) {
                        setConfirmDelete(true);
                        return;
                      }
                      await onDelete(lead.id);
                      close();
                    }}
                  >
                    {confirmDelete ? "Confirm delete" : "Delete lead"}
                  </Button>
                )}
                {dirty && (
                  <span className="text-caption-1-regular text-text-tertiary">
                    Unsaved changes
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" onClick={close}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  disabled={saving}
                  onClick={() => handleSubmit(close)}
                >
                  {saving ? "Updating…" : "Update lead"}
                </Button>
              </div>
            </div>
          </DrawerFooter>
        </>
      )}
    </Drawer>
  );
}
